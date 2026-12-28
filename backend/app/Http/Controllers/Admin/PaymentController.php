<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StorePaymentRequest;
use App\Http\Resources\Admin\PaymentResource;
use App\Models\Invoice;
use App\Models\Payment;
use App\Services\Admin\PaymentService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(private readonly PaymentService $payments) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->integer('perPage', 15), 1), 100);

        $query = Payment::query()
            ->with([
                'user:id,ulid,user_code,name,email',
                'invoice:id,ulid,invoice_code',
                'recordedBy:id,ulid,name',
            ])
            ->when($request->filled('search'), function (Builder $query) use ($request) {
                $search = $request->string('search')->toString();
                $query->where(function (Builder $sub) use ($search) {
                    $sub->where('payment_code', 'ilike', "%{$search}%")
                        ->orWhere('transaction_no', 'ilike', "%{$search}%")
                        ->orWhereHas('invoice', fn (Builder $invoiceQuery) => $invoiceQuery->where('invoice_code', 'ilike', "%{$search}%"))
                        ->orWhereHas('user', function (Builder $userQuery) use ($search) {
                            $userQuery->where('name', 'ilike', "%{$search}%")
                                ->orWhere('email', 'ilike', "%{$search}%")
                                ->orWhere('user_code', 'ilike', "%{$search}%");
                        });
                });
            })
            ->when($request->filled('method'), fn (Builder $q) => $q->where('method', $request->string('method')->toString()))
            ->when($request->filled('subscription'), fn (Builder $q) => $q->whereHas(
                'subscription',
                fn (Builder $sub) => $sub->where('ulid', $request->string('subscription')->toString()),
            ))
            ->orderByDesc('paid_at')
            ->orderByDesc('id');

        $paginator = $query->paginate($perPage)->withQueryString();

        return response()->json([
            'data' => PaymentResource::collection($paginator->items())->resolve(),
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

    public function store(StorePaymentRequest $request, Invoice $invoice): JsonResponse
    {
        $payment = $this->payments->record($invoice, $request->validated(), $request->user());

        $payment->load([
            'user:id,ulid,user_code,name,email',
            'invoice:id,ulid,invoice_code',
            'recordedBy:id,ulid,name',
        ]);

        return response()->json([
            'data' => new PaymentResource($payment),
            'message' => 'Payment recorded.',
        ], 201);
    }
}
