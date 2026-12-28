<?php

namespace App\Observers;

use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Services\ReferenceCodeService;
use Illuminate\Database\Eloquent\Model;

class ReferenceCodeObserver
{
    public function __construct(private readonly ReferenceCodeService $referenceCodes) {}

    public function creating(Model $model): void
    {
        [$column, $entity, $prefix] = match (true) {
            $model instanceof User && $model->isAdmin() => ['user_code', 'admin', 'ADMIN'],
            $model instanceof User => ['user_code', 'user', 'USER'],
            $model instanceof Plan => ['plan_code', 'plan', 'PLAN'],
            $model instanceof Subscription => ['subscription_code', 'subscription', 'SUB'],
            $model instanceof Invoice => ['invoice_code', 'invoice', 'INV'],
            $model instanceof Payment => ['payment_code', 'payment', 'PAY'],
            default => [null, null, null],
        };

        if ($column !== null && blank($model->getAttribute($column))) {
            $model->setAttribute($column, $this->referenceCodes->next($entity, $prefix));
        }
    }
}
