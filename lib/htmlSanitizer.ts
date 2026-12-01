/**
 * Sanitizes HTML content from contentEditable divs
 * Preserves fonts, structure, and formatting while removing only CSS variables and unnecessary styles
 */
export function sanitizeDescriptionHTML(html: string): string {
  if (!html || typeof html !== 'string') return '';

  let cleaned = html;

  // Step 1: Remove only CSS variables and border-color, keep all other styles (especially font-family)
  cleaned = cleaned.replace(/style="([^"]*)"/g, (match, styleContent) => {
    // Remove CSS variables (--c:, --d:, etc.)
    let cleanedStyle = styleContent.replace(/--[a-z0-9]+:\s*[^;]*;?/gi, '');
    // Remove border-color declarations
    cleanedStyle = cleanedStyle.replace(/border-color:\s*[^;]*;?/gi, '');
    // Remove trailing semicolons only
    cleanedStyle = cleanedStyle.trim().replace(/;+$/, '');

    if (cleanedStyle) {
      return `style="${cleanedStyle}"`;
    }
    return '';
  });

  // Step 2: Remove contenteditable and other metadata attributes
  cleaned = cleaned.replace(/\s+contenteditable="[^"]*"/g, '');
  
  // Step 3: Clean data attributes except allowed preview attributes (including Shopee product cards)
  cleaned = cleaned.replace(/\s+data-(?!src|shopee)[a-z-]*="[^"]*"/gi, '');

  // Step 4: Ensure images have proper styling
  cleaned = cleaned.replace(/<img([^>]*)>/g, (match) => {
    let imgTag = match;
    
    // Ensure alt attribute exists
    if (!imgTag.includes('alt=')) {
      if (imgTag.includes('src="')) {
        const srcMatch = imgTag.match(/src="([^"]*)"/);
        const alt = srcMatch ? srcMatch[1].split('/').pop() || 'Product image' : 'Product image';
        imgTag = imgTag.replace(/>$/, ` alt="${alt}">`);
      } else {
        imgTag = imgTag.replace(/>$/, ' alt="Product image">');
      }
    }
    
    // Ensure images have proper responsive styling
    if (!imgTag.includes('style=')) {
      imgTag = imgTag.replace(/>$/, ' style="max-width: 100%; height: auto; border-radius: 0.375rem; border: 1px solid rgb(209, 213, 219); margin: 1rem 0; display: block;">');
    } else {
      // Enhance existing style with responsive properties
      imgTag = imgTag.replace(/style="([^"]*)"/i, (styleMatch, styleContent) => {
        // Add responsive properties if not already there
        let styles = styleContent;
        if (!styles.includes('max-width')) styles += '; max-width: 100%';
        if (!styles.includes('height')) styles += '; height: auto';
        if (!styles.includes('border-radius')) styles += '; border-radius: 0.375rem';
        if (!styles.includes('display')) styles += '; display: block';
        if (!styles.includes('margin')) styles += '; margin: 1rem 0';
        return `style="${styles.replace(/;;+/g, ';').trim()}"`;
      });
    }
    
    return imgTag;
  });

  return cleaned;
}

export function optimizeCloudinaryUrl(url: string): string {
  return url.replace(
    /((?:https?:)?\/\/res\.cloudinary\.com\/[^/\s"'<>]+\/image\/upload\/)([^?#"'<>]*)/i,
    (match, uploadPath: string, remainingPath: string) => {
      const firstSegment = remainingPath.split('/')[0];
      const transformationPrefixes = 'a|ac|af|ar|b|bo|c|cs|d|dn|du|e|eo|f|fl|fps|g|h|ki|l|o|pg|q|r|so|sp|t|u|vc|w|x|y|z';
      const hasTransformation = firstSegment
        .split(',')
        .some((part: string) => new RegExp(`^(?:${transformationPrefixes})_`, 'i').test(part));

      return hasTransformation ? match : `${uploadPath}f_auto,q_auto,w_800/${remainingPath}`;
    },
  );
}

export function prepareProductDescriptionHTML(html: string): string {
  return sanitizeDescriptionHTML(html).replace(/<img\b[^>]*>/gi, (imgTag) => {
    const srcMatch = imgTag.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const src = srcMatch?.[1] ?? srcMatch?.[2] ?? srcMatch?.[3];

    if (src?.trim().toLowerCase().startsWith('data:image/')) {
      return '';
    }

    let updatedTag = imgTag;
    if (srcMatch && src) {
      const optimizedSrc = optimizeCloudinaryUrl(src);
      if (optimizedSrc !== src) {
        updatedTag = updatedTag.replace(
          /(\bsrc\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i,
          (_match, prefix: string, doubleQuoted: string, singleQuoted: string, unquoted: string) => {
            const quote = doubleQuoted !== undefined ? '"' : singleQuoted !== undefined ? "'" : unquoted !== undefined ? '' : '';
            return `${prefix}${quote}${optimizedSrc}${quote}`;
          },
        );
      }
    }

    updatedTag = updatedTag.replace(/\sloading\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, '');
    updatedTag = updatedTag.replace(/\sdecoding\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, '');
    return updatedTag.replace(/\/?>$/, (closing) => ` loading="lazy" decoding="async"${closing}`);
  });
}

