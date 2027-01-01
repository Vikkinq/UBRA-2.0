<?php

use App\Http\Controllers\Admin\FeatureController;
use App\Http\Controllers\Admin\InvoiceController;
use App\Http\Controllers\Admin\MasterdataController;
use App\Http\Controllers\Admin\PaymentController;
use App\Http\Controllers\Admin\PlanController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\SubscriptionController;
use App\Http\Controllers\Admin\SystemSettingController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\CareerProfileController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\JobApplicationController;
use App\Http\Controllers\JobInterviewController;
use App\Services\AuthenticationService;
use App\Support\PermissionCatalog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/test', function () {
    return response()->json([
        'message' => 'UBRA backend is alive',
        'timestamp' => now(),
    ]);
});

// Shared — any authenticated user (regular or admin)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request, AuthenticationService $auth) {
        return $auth->currentUserPayload($request->user());
    });
});

// User App — regular authenticated users
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/dashboard', DashboardController::class);

    Route::get('/job-applications', [JobApplicationController::class, 'index']);
    Route::post('/job-applications', [JobApplicationController::class, 'store']);
    Route::get('/job-applications/{jobApplication}', [JobApplicationController::class, 'show']);
    Route::put('/job-applications/{jobApplication}', [JobApplicationController::class, 'update']);
    Route::patch('/job-applications/{jobApplication}', [JobApplicationController::class, 'update']);
    Route::patch('/job-applications/{jobApplication}/status', [JobApplicationController::class, 'updateStatus']);
    Route::delete('/job-applications/{jobApplication}', [JobApplicationController::class, 'destroy']);

    Route::get('/job-interviews', [JobInterviewController::class, 'index']);
    Route::post('/job-interviews', [JobInterviewController::class, 'store']);
    Route::put('/job-interviews/{jobInterview}', [JobInterviewController::class, 'update']);
    Route::patch('/job-interviews/{jobInterview}', [JobInterviewController::class, 'update']);
    Route::delete('/job-interviews/{jobInterview}', [JobInterviewController::class, 'destroy']);

    Route::get('/career-profile', [CareerProfileController::class, 'show']);
    Route::put('/career-profile', [CareerProfileController::class, 'update']);
    Route::patch('/career-profile', [CareerProfileController::class, 'update']);
    Route::post('/career-profile/photo', [CareerProfileController::class, 'updatePhoto'])->middleware('throttle:10,1');
    Route::delete('/career-profile/photo', [CareerProfileController::class, 'destroyPhoto']);
});

// Admin App — staff with module permissions
Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    Route::get('/permissions', function () {
        return response()->json([
            'groups' => PermissionCatalog::groups(),
        ]);
    })->middleware('permission:view.roles');

    Route::get('/dashboard', function (Request $request, AuthenticationService $auth) {
        return response()->json([
            'message' => 'Welcome, admin.',
            'user' => $auth->currentUserPayload($request->user()),
        ]);
    })->middleware('permission:view.dashboard');

    Route::get('/users', [UserController::class, 'index'])->middleware('permission:view.users');
    Route::get('/users/{user}', [UserController::class, 'show'])->middleware('permission:view.users');
    Route::post('/users', [UserController::class, 'store'])->middleware('permission:create.users');
    Route::put('/users/{user}', [UserController::class, 'update'])->middleware('permission:update.users');
    Route::patch('/users/{user}/status', [UserController::class, 'updateStatus'])->middleware('permission:ban.users');
    Route::delete('/users/{user}', [UserController::class, 'destroy'])->middleware('permission:delete.users');
    Route::patch('/users/{user}/restore', [UserController::class, 'restore'])->middleware('permission:delete.users');
    Route::delete('/users/{user}/force', [UserController::class, 'forceDestroy'])->middleware('permission:delete.users');
    Route::get('/roles/options', [RoleController::class, 'options'])->middleware('permission:view.users');
    Route::get('/roles', [RoleController::class, 'index'])->middleware('permission:view.roles');
    Route::get('/roles/{role}', [RoleController::class, 'show'])->middleware('permission:view.roles');
    Route::post('/roles', [RoleController::class, 'store'])->middleware('permission:create.roles');
    Route::put('/roles/{role}', [RoleController::class, 'update'])->middleware('permission:update.roles');
    Route::delete('/roles/{role}', [RoleController::class, 'destroy'])->middleware('permission:delete.roles');

    Route::get('/features/options', [FeatureController::class, 'options'])->middleware('permission:view.plans');
    Route::get('/features', [FeatureController::class, 'index'])->middleware('permission:view.features');
    Route::get('/features/{feature}', [FeatureController::class, 'show'])->middleware('permission:view.features');
    Route::post('/features', [FeatureController::class, 'store'])->middleware('permission:create.features');
    Route::put('/features/{feature}', [FeatureController::class, 'update'])->middleware('permission:update.features');
    Route::delete('/features/{feature}', [FeatureController::class, 'destroy'])->middleware('permission:delete.features');

    Route::get('/plans/subscription-options', [PlanController::class, 'subscriptionOptions'])
        ->middleware('permission:view.plans');
    Route::get('/plans', [PlanController::class, 'index'])->middleware('permission:view.plans');
    Route::get('/plans/{plan}', [PlanController::class, 'show'])->middleware('permission:view.plans');
    Route::post('/plans', [PlanController::class, 'store'])->middleware('permission:create.plans');
    Route::put('/plans/{plan}', [PlanController::class, 'update'])->middleware('permission:update.plans');
    Route::delete('/plans/{plan}', [PlanController::class, 'destroy'])->middleware('permission:delete.plans');
    Route::patch('/plans/{plan}/restore', [PlanController::class, 'restore'])->middleware('permission:delete.plans');

    Route::get('/subscriptions', [SubscriptionController::class, 'index'])->middleware('permission:view.subscriptions');
    Route::get('/subscriptions/{subscription}', [SubscriptionController::class, 'show'])->middleware('permission:view.subscriptions');

    Route::post('/subscriptions/{subscription}/approve', [SubscriptionController::class, 'approve'])
        ->middleware('permission:update.subscriptions');
    Route::post('/subscriptions/{subscription}/renewal-invoice', [SubscriptionController::class, 'renew'])
        ->middleware('permission:create.billings');

    Route::get('/invoices', [InvoiceController::class, 'index'])->middleware('permission:view.billings');
    Route::get('/invoices/{invoice}', [InvoiceController::class, 'show'])->middleware('permission:view.billings');
    Route::post('/invoices/{invoice}/cancel', [InvoiceController::class, 'cancel'])->middleware('permission:create.billings');
    Route::post('/invoices/{invoice}/waive', [InvoiceController::class, 'waive'])->middleware('permission:create.billings');
    Route::post('/invoices/{invoice}/payments', [PaymentController::class, 'store'])->middleware('permission:create.payments');

    Route::get('/payments', [PaymentController::class, 'index'])->middleware('permission:view.payments');

    Route::get('/masterdata/industries/options', [MasterdataController::class, 'industryOptions'])->middleware('permission:view.masterdata');
    Route::get('/masterdata/{type}', [MasterdataController::class, 'index'])->middleware('permission:view.masterdata');
    Route::post('/masterdata/{type}', [MasterdataController::class, 'store'])->middleware('permission:create.masterdata');
    Route::put('/masterdata/{type}/{id}', [MasterdataController::class, 'update'])->middleware('permission:update.masterdata');
    Route::delete('/masterdata/{type}/{id}', [MasterdataController::class, 'destroy'])->middleware('permission:delete.masterdata');

    Route::get('/settings', [SystemSettingController::class, 'index'])->middleware('permission:view.settings');
    Route::patch('/settings/bulk', [SystemSettingController::class, 'bulkUpdate'])->middleware('permission:update.settings');
});
