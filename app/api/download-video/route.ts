import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import { createReadStream, createWriteStream } from 'fs';
import { unlink, access } from 'fs/promises';
import path from 'path';
import os from 'os';

const execPromise = promisify(exec);

interface DownloadRequest {
    url: string;
    platform: string;
}

// Download video using system command (yt-dlp or youtube-dl)
async function downloadVideoWithCommandLine(url: string, outputPath: string): Promise<string> {
    try {
        // Try yt-dlp first
        try {
            const command = `yt-dlp -f best -o "${outputPath}" "${url}"`;
            const { stderr } = await execPromise(command, {
                timeout: 300000, // 5 minutes timeout
            });

            if (stderr && stderr.includes('ERROR')) {
                throw new Error(stderr);
            }

            return outputPath;
        } catch {
            console.log('[Download] yt-dlp not available, trying youtube-dl');
            
            // Fallback to youtube-dl
            const command = `youtube-dl -f best -o "${outputPath}" "${url}"`;
            const { stderr } = await execPromise(command, {
                timeout: 300000,
            });

            if (stderr && stderr.includes('ERROR')) {
                throw new Error(stderr);
            }

            return outputPath;
        }
    } catch (error) {
        throw new Error(`Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

// Fallback: Try to use Node-based solutions for YouTube only
async function downloadVideoWithNodeFallback(url: string, outputPath: string): Promise<string> {
    try {
        // Try importing ytdl-core if available (YouTube only)
        if (url.includes('youtube.com') || url.includes('youtu.be')) {
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const ytdlModule = await import('ytdl-core' as any);
                const ytdl = ytdlModule.default;
                
                const stream = ytdl(url, { quality: 'highest' });
                const fsStream = createWriteStream(outputPath);
                
                return new Promise((resolve, reject) => {
                    stream.on('end', () => resolve(outputPath));
                    stream.on('error', reject);
                    fsStream.on('error', reject);
                    stream.pipe(fsStream);
                });
            } catch {
                console.log('[Download] ytdl-core not available');
            }
        }
    } catch {
        // Continue to throw error below
    }

    throw new Error('No video download tool available for this platform');
}

export async function POST(request: NextRequest) {
    let tempFilePath: string | null = null;

    try {
        const body: DownloadRequest = await request.json();
        const { url, platform } = body;

        if (!url) {
            return NextResponse.json(
                { message: 'URL video không được cung cấp' },
                { status: 400 }
            );
        }

        if (!platform) {
            return NextResponse.json(
                { message: 'Nền tảng không được xác định' },
                { status: 400 }
            );
        }

        // Validate URL format
        try {
            new URL(url);
        } catch {
            return NextResponse.json(
                { message: 'URL không hợp lệ' },
                { status: 400 }
            );
        }

        // Create temp directory and file path
        const tmpDir = os.tmpdir();
        const timestamp = Date.now();
        const fileName = `video_${platform.toLowerCase()}_${timestamp}`;
        tempFilePath = path.join(tmpDir, `${fileName}.mp4`);

        console.log(`[Download] Starting download for ${platform}: ${url}`);

        let downloadSuccess = false;

        // Try different methods in order
        const methods = [
            { name: 'yt-dlp/youtube-dl command', fn: () => downloadVideoWithCommandLine(url, tempFilePath!) },
            { name: 'Node fallback (YouTube with ytdl-core)', fn: () => downloadVideoWithNodeFallback(url, tempFilePath!) },
        ];

        let lastError: Error | null = null;

        for (const method of methods) {
            try {
                console.log(`[Download] Trying ${method.name}`);
                await method.fn();
                downloadSuccess = true;
                console.log(`[Download] Successfully downloaded using ${method.name}`);
                break;
            } catch (error) {
                lastError = error instanceof Error ? error : new Error(String(error));
                console.log(`[Download] ${method.name} failed:`, lastError.message);
                continue;
            }
        }

        if (!downloadSuccess) {
            throw lastError || new Error('All download methods failed');
        }

        // Check if file exists
        try {
            await access(tempFilePath);
        } catch {
            throw new Error('Downloaded file not found');
        }

        // Read the file
        const fileStream = createReadStream(tempFilePath);
        
        // Create response with file stream
        const response = new Response(fileStream as unknown as BodyInit, {
            status: 200,
            headers: {
                'Content-Type': 'video/mp4',
                'Content-Disposition': `attachment; filename="${fileName}.mp4"`,
                'Cache-Control': 'no-cache, no-store, must-revalidate',
            },
        });

        // Clean up temp file after response is sent
        response.headers.set('X-Temp-File', tempFilePath);

        // Schedule cleanup after a delay
        setTimeout(() => {
            unlink(tempFilePath!).catch((err) => {
                console.error(`[Download] Failed to clean up temp file: ${err}`);
            });
        }, 5000);

        return response;

    } catch (error) {
        console.error('[Download] Error:', error);

        // Clean up temp file on error
        if (tempFilePath) {
            unlink(tempFilePath).catch((err) => {
                console.error(`[Download] Failed to clean up temp file on error: ${err}`);
            });
        }

        const errorMessage = error instanceof Error ? error.message : 'Lỗi không xác định';

        // Check if it's a tool not found error
        if (errorMessage.includes('not found') || errorMessage.includes('not available')) {
            return NextResponse.json(
                {
                    message: 'Tính năng tải video chưa được cấu hình',
                    details: 'yt-dlp không được tìm thấy. Vui lòng đảm bảo Dockerfile được cấu hình đúng'
                },
                { status: 503 }
            );
        }

        return NextResponse.json(
            { message: `Lỗi khi tải video: ${errorMessage}` },
            { status: 500 }
        );
    }
}

// GET endpoint for checking API status
export async function GET() {
    try {
        // Check for available tools
        const tools = [];

        try {
            await execPromise('yt-dlp --version');
            tools.push('yt-dlp');
        } catch {
            try {
                await execPromise('youtube-dl --version');
                tools.push('youtube-dl');
            } catch {
                // Tools not available
            }
        }

        try {
            await import('youtube-dl-exec');
            tools.push('youtube-dl-exec (npm)');
        } catch {
            // Package not available
        }

        try {
            await import('ytdl-core');
            tools.push('ytdl-core (npm) - YouTube only');
        } catch {
            // Package not available
        }

        const status = tools.length > 0 
            ? `Video download ready (using: ${tools.join(', ')})` 
            : 'Video download tools not configured';

        return NextResponse.json({
            status: status,
            availableTools: tools,
            message: tools.length > 0 
                ? 'Video download API is ready' 
                : 'Install yt-dlp to enable downloads',
            supportedPlatforms: ['Facebook', 'TikTok', 'Instagram', 'YouTube', 'and 1000+ more'],
            deploymentInfo: 'Using Docker with yt-dlp installed'
        });
    } catch (error) {
        return NextResponse.json({
            status: 'Error checking tools',
            error: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 500 });
    }
}
