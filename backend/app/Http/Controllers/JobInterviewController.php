<?php

namespace App\Http\Controllers;

use App\Http\Requests\JobInterview\JobInterviewStoreRequest;
use App\Http\Requests\JobInterview\JobInterviewUpdateRequest;
use App\Models\JobInterview;
use App\Services\JobInterviewService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;

class JobInterviewController extends Controller
{
    private const RESPONSE_RELATIONS = [
        'jobApplication.company:id,name',
        'jobApplication.status:id,name',
    ];

    public function __construct(private readonly JobInterviewService $interviews)
    {
        $this->authorizeResource(JobInterview::class, 'jobInterview');
    }

    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->integer('perPage', 15), 1), 100);
        $filters = $request->validate([
            'scheduledDate' => ['sometimes', 'date_format:Y-m-d'],
            'scheduledFrom' => ['sometimes', 'date_format:Y-m-d'],
            'scheduledTo' => ['sometimes', 'date_format:Y-m-d', 'after_or_equal:scheduledFrom'],
        ]);

        $interviews = JobInterview::query()
            ->when($filters['scheduledDate'] ?? null, fn (Builder $query, string $date) => $query->whereBetween('scheduled_at', [
                $this->startOfDay($date),
                $this->endOfDay($date),
            ])
            )
            ->when($filters['scheduledFrom'] ?? null, fn (Builder $query, string $date) => $query->where('scheduled_at', '>=', $this->startOfDay($date))
            )
            ->when($filters['scheduledTo'] ?? null, fn (Builder $query, string $date) => $query->where('scheduled_at', '<=', $this->endOfDay($date))
            )
            ->with(self::RESPONSE_RELATIONS)
            ->orderBy('scheduled_at')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();

        return response()->json([
            'data' => $interviews->items(),
            'meta' => [
                'total' => $interviews->total(),
                'perPage' => $interviews->perPage(),
                'currentPage' => $interviews->currentPage(),
                'lastPage' => $interviews->lastPage(),
                'from' => $interviews->firstItem(),
                'to' => $interviews->lastItem(),
            ],
        ]);
    }

    public function store(JobInterviewStoreRequest $request): JsonResponse
    {
        $interview = $this->interviews->create($request->user(), $request->validated());

        return response()->json(
            $interview->load(self::RESPONSE_RELATIONS),
            201
        );
    }

    public function update(JobInterviewUpdateRequest $request, JobInterview $jobInterview): JsonResponse
    {
        $jobInterview = $this->interviews->update($jobInterview, $request->validated());

        return response()->json($jobInterview->load(self::RESPONSE_RELATIONS));
    }

    public function destroy(JobInterview $jobInterview): Response
    {
        $this->interviews->delete($jobInterview);

        return response()->noContent();
    }

    private function startOfDay(string $date): Carbon
    {
        return Carbon::parse($date, config('app.timezone'))->startOfDay();
    }

    private function endOfDay(string $date): Carbon
    {
        return Carbon::parse($date, config('app.timezone'))->endOfDay();
    }
}
