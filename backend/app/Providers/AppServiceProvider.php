<?php

namespace App\Providers;

use App\Models\Document;
use App\Models\JobApplication;
use App\Models\JobInterview;
use App\Models\Plan;
use App\Models\User;
use App\Observers\ReferenceCodeObserver;
use App\Policies\DocumentPolicy;
use App\Policies\JobApplicationPolicy;
use App\Policies\JobInterviewPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::before(function (?User $user): ?bool {
            if ($user?->hasRole('super_admin')) {
                return true;
            }

            return null;
        });

        Gate::policy(JobApplication::class, JobApplicationPolicy::class);
        Gate::policy(JobInterview::class, JobInterviewPolicy::class);
        Gate::policy(Document::class, DocumentPolicy::class);

        User::observe(ReferenceCodeObserver::class);
        JobApplication::observe(ReferenceCodeObserver::class);
        JobInterview::observe(ReferenceCodeObserver::class);
        Document::observe(ReferenceCodeObserver::class);
        Plan::observe(ReferenceCodeObserver::class);
    }
}
