<?php

namespace App\Http\Controllers;

use App\Http\Requests\JobApplication\JobApplicationStoreRequest;
use App\Http\Requests\JobApplication\JobApplicationUpdateRequest;
use App\Http\Requests\JobApplication\JobApplicationUpdateStatusRequest;
use App\Models\JobApplication;
use App\Models\MdApplicationStatus;
use App\Models\MdCompany;
use App\Models\MdEmploymentType;
use App\Models\MdIndustry;
use App\Models\MdJobSource;
use App\Services\JobApplicationService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JobApplicationController extends Controller
{
    public function __construct(private readonly JobApplicationService $applications)
    {
        $this->authorizeResource(JobApplication::class, 'jobApplication', [
            'except' => ['updateStatus'],
        ]);
    }

    //
    protected function sortableColumns(): array
    {
        return [
            'jobTitle' => 'job_title',
            'appliedAt' => 'applied_at',
            'createdAt' => 'created_at',
            'salaryMin' => 'salary_min',
        ];
    }

    private const RESPONSE_RELATIONS = ['company.industry', 'status', 'employmentType', 'source'];

    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->integer('perPage', 15), 1), 100);
        $sortField = $request->string('sortField', 'createdAt')->toString();
        $sortOrder = (int) $request->integer('sortOrder', -1);
        $sortColumn = $this->sortableColumns()[$sortField] ?? 'created_at';
        $sortDirection = $sortOrder === 1 ? 'asc' : 'desc';

        $query = $request->user()
            ->jobApplications()
            ->with(['company:id,name', 'status:id,name', 'employmentType:id,name', 'source:id,name'])
            ->when($request->filled('search'), function (Builder $query) use ($request) {
                $search = $request->string('search')->toString();

                $query->where(function (Builder $sub) use ($search) {
                    $sub->where('job_title', 'ilike', "%{$search}%")
                        ->orWhere('company_name', 'ilike', "%{$search}%")
                        ->orWhereHas('company', fn (Builder $c) => $c->where('name', 'ilike', "%{$search}%"));
                });
            })
            ->when($request->filled('statusId'), function (Builder $query) use ($request) {
                $query->where('status_id', (int) $request->integer('statusId'));
            })
            ->when($request->filled('employmentTypeId'), function (Builder $query) use ($request) {
                $query->where('employment_type_id', (int) $request->integer('employmentTypeId'));
            })
            ->when($request->filled('sourceId'), function (Builder $query) use ($request) {
                $query->where('source_id', (int) $request->integer('sourceId'));
            })
            ->when($request->filled('companyId'), function (Builder $query) use ($request) {
                $query->where('company_id', (int) $request->integer('companyId'));
            })
            ->when($request->filled('appliedFrom'), function (Builder $query) use ($request) {
                $query->whereDate('applied_at', '>=', $request->string('appliedFrom')->toString());
            })
            ->when($request->filled('appliedTo'), function (Builder $query) use ($request) {
                $query->whereDate('applied_at', '<=', $request->string('appliedTo')->toString());
            })
            ->orderBy($sortColumn, $sortDirection)
            ->orderByDesc('id');

        $applications = $query->paginate($perPage)->withQueryString();

        return response()->json([
            'data' => $applications->items(),
            'meta' => [
                'total' => $applications->total(),
                'perPage' => $applications->perPage(),
                'currentPage' => $applications->currentPage(),
                'lastPage' => $applications->lastPage(),
                'from' => $applications->firstItem(),
                'to' => $applications->lastItem(),
            ],
            'filters' => [
                'search' => $request->string('search')->toString(),
                'statusId' => $request->input('statusId'),
                'employmentTypeId' => $request->input('employmentTypeId'),
                'sourceId' => $request->input('sourceId'),
                'companyId' => $request->input('companyId'),
                'appliedFrom' => $request->string('appliedFrom')->toString(),
                'appliedTo' => $request->string('appliedTo')->toString(),
                'sortField' => $sortField,
                'sortOrder' => $sortOrder,
            ],
            'statuses' => MdApplicationStatus::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->get(['id', 'name'])
                ->map(fn (MdApplicationStatus $status) => [
                    'label' => $status->name,
                    'value' => $status->id,
                ])
                ->values(),
            'employmentTypes' => MdEmploymentType::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->get(['id', 'name'])
                ->map(fn (MdEmploymentType $type) => [
                    'label' => $type->name,
                    'value' => $type->id,
                ])
                ->values(),
            'sources' => MdJobSource::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->get(['id', 'name'])
                ->map(fn (MdJobSource $source) => [
                    'label' => $source->name,
                    'value' => $source->id,
                ])
                ->values(),
            'industries' => MdIndustry::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->get(['id', 'name'])
                ->map(fn (MdIndustry $industry) => [
                    'label' => $industry->name,
                    'value' => $industry->id,
                ])
                ->values(),

            'companies' => MdCompany::query()
                ->with('industry:id,name')
                ->orderBy('name')
                ->get(['id', 'name', 'industry_id'])
                ->map(fn (MdCompany $company) => [
                    'id' => $company->id,
                    'name' => $company->name,
                    'industry' => $company->industry
                        ? ['id' => $company->industry->id, 'name' => $company->industry->name]
                        : null,
                ])
                ->values(),
        ]);
    }

    public function store(JobApplicationStoreRequest $request)
    {
        $jobApplication = $this->applications->create($request->user(), $request->validated());

        return response()->json($jobApplication->load(self::RESPONSE_RELATIONS), 201);
    }

    public function show(JobApplication $jobApplication)
    {
        return $jobApplication->load([
            'company',
            'status',
            'employmentType',
            'source',
            'interviews' => fn ($query) => $query->orderBy('scheduled_at')->orderBy('id'),
            'documents' => fn ($query) => $query->orderByDesc('created_at'),
            'history' => fn ($query) => $query
                ->orderByDesc('changed_at')
                ->orderByDesc('id')
                ->with(['fromStatus:id,name', 'toStatus:id,name']),
        ]);
    }

    public function update(JobApplicationUpdateRequest $request, JobApplication $jobApplication)
    {
        $jobApplication = $this->applications->update($jobApplication, $request->validated());

        return $jobApplication->load(self::RESPONSE_RELATIONS);
    }

    public function updateStatus(JobApplicationUpdateStatusRequest $request, JobApplication $jobApplication)
    {
        $this->authorize('update', $jobApplication);

        $jobApplication = $this->applications->changeStatus($jobApplication, (int) $request->validated('status_id'));

        return $jobApplication->load(self::RESPONSE_RELATIONS);
    }

    public function destroy(JobApplication $jobApplication)
    {
        $jobApplication->delete();

        return response()->json(null, 204);
    }
}
