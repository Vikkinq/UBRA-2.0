<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Permission groups (admin modules)
    |--------------------------------------------------------------------------
    |
    | Module key => label + permissions map (permission key => short description).
    | Keys use action.module (e.g. view.users). Add new modules here only.
    |
    */

    'groups' => [
        'dashboard' => [
            'label' => 'Dashboard',
            'permissions' => [
                'view.dashboard' => 'View admin dashboard',
            ],
        ],
        'users' => [
            'label' => 'Users',
            'permissions' => [
                'view.users' => 'View users',
                'create.users' => 'Create users',
                'update.users' => 'Update users',
                'delete.users' => 'Delete users',
                'ban.users' => 'Ban users',
                'impersonate.users' => 'Impersonate users',
            ],
        ],
        'roles' => [
            'label' => 'Roles & Permissions',
            'permissions' => [
                'view.roles' => 'View roles',
                'create.roles' => 'Create roles',
                'update.roles' => 'Update roles',
                'delete.roles' => 'Delete roles',
            ],
        ],
        'plans' => [
            'label' => 'Plans',
            'permissions' => [
                'view.plans' => 'View plans',
                'create.plans' => 'Create plans',
                'update.plans' => 'Update plans',
                'delete.plans' => 'Delete plans',
            ],
        ],
        'features' => [
            'label' => 'Features',
            'permissions' => [
                'view.features' => 'View features',
                'create.features' => 'Create features',
                'update.features' => 'Update features',
                'delete.features' => 'Delete features',
            ],
        ],
        'masterdata' => [
            'label' => 'Masterdata',
            'permissions' => [
                'view.masterdata' => 'View masterdata',
                'create.masterdata' => 'Create masterdata',
                'update.masterdata' => 'Update masterdata',
                'delete.masterdata' => 'Delete masterdata',
            ],
        ],
        'subscriptions' => [
            'label' => 'Subscriptions',
            'permissions' => [
                'view.subscriptions' => 'View subscriptions',
                'update.subscriptions' => 'Update subscriptions',
            ],
        ],
        'billings' => [
            'label' => 'Billings',
            'permissions' => [
                'view.billings' => 'View billings',
                'create.billings' => 'Create billings',
            ],
        ],
        'payments' => [
            'label' => 'Payments',
            'permissions' => [
                'view.payments' => 'View payments',
                'create.payments' => 'Create payments',
            ],
        ],
        'support' => [
            'label' => 'Support',
            'permissions' => [
                'view.support' => 'View support tickets',
                'reply.support' => 'Reply to tickets',
                'close.support' => 'Close tickets',
            ],
        ],
        'announcements' => [
            'label' => 'Announcements',
            'permissions' => [
                'view.announcements' => 'View announcements',
                'create.announcements' => 'Create announcements',
                'update.announcements' => 'Update announcements',
                'delete.announcements' => 'Delete announcements',
            ],
        ],
        'reports' => [
            'label' => 'Reports',
            'permissions' => [
                'view.reports' => 'View reports',
            ],
        ],
        'audit_logs' => [
            'label' => 'Audit Logs',
            'permissions' => [
                'view.logs' => 'View audit logs',
            ],
        ],
        'settings' => [
            'label' => 'Settings',
            'permissions' => [
                'view.settings' => 'View settings',
                'update.settings' => 'Update settings',
            ],
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Default role → permission keys
    |--------------------------------------------------------------------------
    |
    | super_admin: empty — Gate::before grants all abilities.
    | user: empty — plan features define user-side access.
    | admin: staff defaults; extend when you onboard admin users.
    |
    */

    'role_permissions' => [
        'super_admin' => [],
        'user' => [],
        'admin' => [],
    ],

];
