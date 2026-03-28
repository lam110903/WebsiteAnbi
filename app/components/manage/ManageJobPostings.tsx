'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import JobsListHeader from './JobsListHeader';
import JobsListFilters from './JobsListFilters';
import JobsList from './JobsList';
import DeleteJobModal from './DeleteJobModal';
import ApplicationsListModal from './ApplicationsListModal';
import ApplicationDetailModal from './ApplicationDetailModal';

interface JobPosting {
    id: string;
    title: string;
    company: string;
    logo?: string;
    location: string;
    salary: string;
    category: string;
    type: string;
    createdAt: string;
    expiryDate?: string;
    status: 'active' | 'expired' | 'draft';
    views: number;
    applications: number;
}

interface APIJob {
    _id: string;
    id?: string;
    userId: string;
    jobTitle: string;
    companyName: string;
    companyLogo?: string;
    description: string;
    location: string;
    salaryFrom: string;
    salaryTo: string;
    salaryType: 'range' | 'agreement';
    jobCategory: 'seo' | 'ads' | 'development' | 'design' | 'marketing' | 'sales' | 'accounting' | 'hr' | 'support' | 'content' | 'video' | 'ecommerce' | 'business' | 'other';
    jobType: 'full-time' | 'part-time' | 'internship' | 'other';
    hiringQuantity: number;
    qualification: string;
    requirements: string[];
    benefits: string;
    workingTime: string;
    displayDuration: number;
    expiryDate: string;
    agreeTerms: boolean;
    createdAt: string;
    updatedAt: string;
    views?: number;
    applications?: number;
}

interface ManageJobPostingsProps {
    userId: string;
    onCreateNew?: () => void;
    onEdit?: (job: APIJob) => void;
}

interface ApplicationDetail {
    _id: string;
    jobId: string;
    userId: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    coverLetter: string;
    cvFile: string | null;
    cvFileName: string | null;
    status: 'pending' | 'reviewed' | 'accepted' | 'rejected';
    createdAt: string;
    updatedAt: string;
}

export default function ManageJobPostings({ userId, onCreateNew, onEdit }: ManageJobPostingsProps) {
    const router = useRouter();
    const [jobPostings, setJobPostings] = useState<JobPosting[]>([]);
    const [rawJobData, setRawJobData] = useState<Map<string, APIJob>>(new Map());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'expired' | 'draft'>('all');
    const [sortBy, setSortBy] = useState<'newest' | 'views' | 'applications'>('newest');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [jobToDelete, setJobToDelete] = useState<string | null>(null);
    const [showApplicationsModal, setShowApplicationsModal] = useState(false);
    const [applications, setApplications] = useState<ApplicationDetail[]>([]);
    const [loadingApplications, setLoadingApplications] = useState(false);
    const [showApplicationModal, setShowApplicationModal] = useState(false);
    const [selectedApplication, setSelectedApplication] = useState<ApplicationDetail | null>(null);

    const fetchJobPostings = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            // First, sync applications count from database
            try {
                await fetch('/api/jobs/sync-applications', { method: 'POST' });
            } catch (syncError) {
                console.error('Error syncing applications:', syncError);
                // Don't fail if sync fails - continue with fetching
            }

            const response = await fetch(`/api/jobs?userId=${userId}&limit=500&t=${Date.now()}`, { cache: 'no-store' });
            if (!response.ok) {
                throw new Error('Không thể tải danh sách bài đăng');
            }

            const data = await response.json();
            const jobsData: APIJob[] = data.data || [];

            // Transform MongoDB documents to component interface
            const jobMap = new Map<string, APIJob>();
            const jobs: JobPosting[] = jobsData.map((job: APIJob) => {
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const expiryDate = new Date(job.expiryDate);
                expiryDate.setHours(0, 0, 0, 0);

                const isExpired = expiryDate < today;
                const jobId = job._id || job.id || '';

                // Store raw API job data for editing
                jobMap.set(jobId, job);

                return {
                    id: jobId,
                    title: job.jobTitle,
                    company: job.companyName,
                    logo: job.companyLogo || '',
                    location: job.location,
                    salary: job.salaryType === 'agreement'
                        ? 'Thỏa thuận'
                        : `${job.salaryFrom} - ${job.salaryTo}`,
                    category: job.jobCategory,
                    type: job.jobType,
                    createdAt: job.createdAt,
                    expiryDate: job.expiryDate,
                    status: isExpired ? 'expired' : 'active',
                    views: job.views || 0,
                    applications: job.applications || 0,
                };
            });

            setRawJobData(jobMap);
            setJobPostings(jobs);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu');
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        if (userId) {
            fetchJobPostings();
        }
    }, [userId, fetchJobPostings]);

    const handleDelete = useCallback(
        async (jobId: string) => {
            try {
                const response = await fetch(`/api/jobs/${jobId}`, { method: 'DELETE' });
                if (!response.ok) {
                    throw new Error('Không thể xóa bài đăng');
                }

                setJobPostings((prev) => prev.filter((job) => job.id !== jobId));
                setError(null);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Lỗi khi xóa bài đăng');
            }
        },
        []
    );

    const handleDeleteJob = (jobId: string | null) => {
        if (jobId) {
            handleDelete(jobId);
        }
    };

    const fetchApplications = useCallback(async (jobId: string) => {
        try {
            setLoadingApplications(true);
            const response = await fetch(`/api/applications?jobId=${jobId}&userId=${userId}`);
            if (!response.ok) {
                throw new Error('Không thể tải danh sách ứng tuyển');
            }

            const data = await response.json();
            setApplications(data.data || []);
            setShowApplicationsModal(true);
        } catch (err) {
            console.error('Error fetching applications:', err);
            setApplications([]);
            setShowApplicationsModal(true);
        } finally {
            setLoadingApplications(false);
        }
    }, [userId]);

    const handleViewApplications = (jobId: string) => {
        fetchApplications(jobId);
    };

    const handleCopyLink = (jobId: string) => {
        const link = `${window.location.origin}/forum/job/${jobId}`;
        navigator.clipboard.writeText(link);
    };

    const getStatusBadge = (status: string) => {
        const statusMap: Record<
            string,
            { label: string; bg: string; text: string }
        > = {
            active: {
                label: 'Đang hoạt động',
                bg: 'bg-green-100',
                text: 'text-green-700',
            },
            expired: {
                label: 'Hết hạn',
                bg: 'bg-gray-100',
                text: 'text-gray-700',
            },
            draft: {
                label: 'Nháp',
                bg: 'bg-yellow-100',
                text: 'text-yellow-700',
            },
        };

        const s = statusMap[status] || statusMap.active;
        return <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${s.bg} ${s.text}`}>{s.label}</span>;
    };

    const filteredJobs = jobPostings
        .filter(job => job.id && (filterStatus === 'all' || job.status === filterStatus))
        .sort((a, b) => {
            if (sortBy === 'newest') {
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            } else if (sortBy === 'views') {
                return b.views - a.views;
            } else if (sortBy === 'applications') {
                return b.applications - a.applications;
            }
            return 0;
        });

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-orange-500"></div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <JobsListHeader
                totalJobs={filteredJobs.length}
                onCreateNew={onCreateNew}
            />

            {/* Error Alert */}
            {error && (
                <div className="rounded-lg bg-red-50 p-4 text-red-700 flex items-start gap-3">
                    <AlertCircle size={20} className="shrink-0 mt-0.5" />
                    <div>
                        <p className="font-semibold">Lỗi</p>
                        <p className="text-sm">{error}</p>
                    </div>
                </div>
            )}

            {/* Filters and Sort */}
            <JobsListFilters
                filterStatus={filterStatus}
                sortBy={sortBy}
                onFilterChange={(value) => setFilterStatus(value as 'all' | 'active' | 'expired' | 'draft')}
                onSortChange={(value) => setSortBy(value as 'newest' | 'views' | 'applications')}
                showFilters={jobPostings.length > 0}
            />

            {/* Jobs List */}
            <JobsList
                jobs={filteredJobs}
                userId={userId}
                getStatusBadge={getStatusBadge}
                onViewApplications={handleViewApplications}
                onCopyLink={handleCopyLink}
                onEdit={(job) => {
                    if (onEdit) {
                        // Pass the raw API job data for editing
                        const rawJob = rawJobData.get(job.id);
                        if (rawJob) {
                            onEdit(rawJob);
                        }
                    } else {
                        router.push(`/admin/jobs/${job.id}/edit`);
                    }
                }}
                onDelete={(jobId) => {
                    setJobToDelete(jobId);
                    setShowDeleteModal(true);
                }}
            />

            {/* Delete Modal */}
            <DeleteJobModal
                isOpen={showDeleteModal}
                onConfirm={() => {
                    if (jobToDelete) {
                        handleDeleteJob(jobToDelete);
                    }
                    setShowDeleteModal(false);
                    setJobToDelete(null);
                }}
                onCancel={() => {
                    setShowDeleteModal(false);
                    setJobToDelete(null);
                }}
            />

            {/* Applications List Modal */}
            <ApplicationsListModal
                isOpen={showApplicationsModal}
                applications={applications}
                isLoading={loadingApplications}
                onClose={() => {
                    setShowApplicationsModal(false);
                    setApplications([]);
                }}
                onSelectApplication={(app) => {
                    setSelectedApplication(app);
                    setShowApplicationModal(true);
                }}
            />

            {/* Application Detail Modal */}
            <ApplicationDetailModal
                isOpen={showApplicationModal}
                application={selectedApplication}
                onClose={() => {
                    setShowApplicationModal(false);
                    setSelectedApplication(null);
                }}
            />
        </div>
    );
}
