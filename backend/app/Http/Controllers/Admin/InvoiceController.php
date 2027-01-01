<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\InvoiceActionRequest;
use App\Http\Resources\Admin\InvoiceResource;
use App\Models\Invoice;
use App\Services\Admin\InvoiceService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InvoiceController extends Controller
{
    public function __construct(private readonly InvoiceService $invoices) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->integer('perPage', 15), 1), 100);

        $query = Invoice::query()
            ->with([
                'user:id,ulid,user_code,name,email',
                'plan:id,ulid,name,slug',
            ])
            ->when($request->filled('search'), function (Builder $query) use ($request) {
                $search = $request->string('search')->toString();
                $query->where(function (Builder $sub) use ($search) {
                    $sub->where('invoice_code', 'ilike', "%{$search}%")
                        ->orWhereHas('user', function (Builder $userQuery) use ($search) {
                            $userQuery->where('name', 'ilike', "%{$search}%")
                                ->orWhere('email', 'ilike', "%{$search}%")
                                ->orWhere('user_code', 'ilike', "%{$search}%");
                        });
                });
            })
            ->when($request->filled('status'), fn (Builder $q) => $q->where('status', $request->string('status')->toString()))
            ->when($request->filled('type'), fn (Builder $q) => $q->where('type', $request->string('type')->toString()))
            ->when($request->filled('subscription'), fn (Builder $q) => $q->whereHas(
                'subscription',
                fn (Builder $sub) => $sub->where('ulid', $request->string('subscription')->toString()),
            ))
            ->orderByDesc('issued_at')
            ->orderByDesc('id');

        $paginator = $query->paginate($perPage)->withQueryString();

        return response()->json([
            'data' => InvoiceResource::collection($paginator->items())->resolve(),
            'meta' => [
                'total' => $paginator->total(),
                'perPage' => $paginator->perPage(),
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
        ]);
    }

    public function show(Invoice $invoice): JsonResponse
    {
        return response()->json([
            'data' => new InvoiceResource($this->loadDetails($invoice)),
        ]);
    }

    public function cancel(InvoiceActionRequest $request, Invoice $invoice): JsonResponse
    {
        $updated = $this->invoices->cancel($invoice, $request->user(), $request->validated('notes'));

        return response()->json([
            'data' => new InvoiceResource($this->loadDetails($updated)),
            'message' => 'Invoice cancelled.',
        ]);
    }

    public function waive(InvoiceActionRequest $request, Invoice $invoice): JsonResponse
    {
        $updated = $this->invoices->waive($invoice, $request->user(), $request->validated('notes'));

        return response()->json([
            'data' => new InvoiceResource($this->loadDetails($updated)),
            'message' => 'Invoice waived.',
        ]);
    }

    private function loadDetails(Invoice $invoice): Invoice
    {
        return $invoice->refresh()->load([
            'user:id,ulid,user_code,name,email',
            'plan:id,ulid,name,slug',
            'subscription:id,ulid,subscription_code,status',
            'recordedBy:id,ulid,name',
            'adjustments',
            'payments' => fn ($query) => $query->with('recordedBy:id,ulid,name')->orderByDesc('paid_at'),
        ]);
    }
}
