<?php

namespace App\Http\Controllers;

use App\Models\JobInterview;
use App\Models\MdApplicationStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    private const NO_RESPONSE_STATUS_NAMES = ['Applied', 'Withdrawn'];

    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        $statuses = MdApplicationStatus::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get(['id', 'name']);

        $countsByStatusId = $user->jobApplications()
            ->selectRaw('status_id, count(*) as aggregate')
            ->groupBy('status_id')
            ->pluck('aggregate', 'status_id');

        $totalApplications = (int) $countsByStatusId->sum();

        $funnel = $statuses->map(fn (MdApplicationStatus $status) => [
            'statusId' => $status->id,
            'label' => $status->name,
            'count' => (int) ($countsByStatusId[$status->id] ?? 0),
        ])->values();

        $noResponseStatusIds = $statuses
            ->whereIn('name', self::NO_RESPONSE_STATUS_NAMES)
            ->pluck('id');

        $respondedCount = $user->jobApplications()
            ->when($noResponseStatusIds->isNotEmpty(), fn ($query) => $query->whereNotIn('status_id', $noResponseStatusIds))
            ->count();

        $responseRate = $totalApplications > 0
            ? round(($respondedCount / $totalApplications) * 100, 1)
            : 0.0;

        $activePipelineIds = $statuses
            ->whereIn('name', ['Screening', 'Interview', 'Offer'])
            ->pluck('id');

        $activeInPipeline = $user->jobApplications()
            ->whereIn('status_id', $activePipelineIds)
            ->count();

        $totalInterviews = JobInterview::query()->count();

        $upcomingInterviews = JobInterview::query()
            ->whereNotNull('scheduled_at')
            ->where('scheduled_at', '>=', now())
            ->with(['jobApplication:id,job_title,company_id,company_name', 'jobApplication.company:id,name'])
            ->orderBy('scheduled_at')
            ->limit(5)
            ->get(['id', 'job_application_id', 'round_name', 'interview_type', 'scheduled_at', 'location']);

        $applicationsThisMonth = $user->jobApplications()
            ->whereMonth('applied_at', now()->month)
            ->whereYear('applied_at', now()->year)
            ->count();

        return response()->json([
            'summary' => [
                'totalApplications' => $totalApplications,
                'activeInPipeline' => $activeInPipeline,
                'totalInterviews' => $totalInterviews,
                'applicationsThisMonth' => $applicationsThisMonth,
                'responseRate' => $responseRate,
                'respondedCount' => $respondedCount,
            ],
            'funnel' => $funnel,
            'upcomingInterviews' => $upcomingInterviews,
        ]);
    }
}
