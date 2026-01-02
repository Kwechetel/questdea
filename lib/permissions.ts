import { Role } from "@prisma/client";

/**
 * Role-based permissions configuration
 * Defines what each role can access in the admin dashboard
 */

export interface Permission {
  canViewLeads: boolean;
  canManageLeads: boolean;
  canViewCaseStudies: boolean;
  canCreateCaseStudies: boolean;
  canEditCaseStudies: boolean;
  canDeleteCaseStudies: boolean;
  canViewInsights: boolean;
  canCreateInsights: boolean;
  canEditInsights: boolean;
  canDeleteInsights: boolean;
  canViewTeamMembers: boolean;
  canManageTeamMembers: boolean;
  canViewWhatsApp: boolean;
  canManageWhatsApp: boolean;
  canViewBackups: boolean;
  canManageBackups: boolean;
  canManageUsers: boolean;
  canViewUsers: boolean;
  canViewAnalytics: boolean;
  canViewDatabase: boolean;
  canManageSettings: boolean;
  canViewActivityLogs: boolean;
  canViewContent: boolean;
  canManageContent: boolean;
}

export const rolePermissions: Record<Role, Permission> = {
  [Role.ADMIN]: {
    canViewLeads: true,
    canManageLeads: true,
    canViewCaseStudies: true,
    canCreateCaseStudies: true,
    canEditCaseStudies: true,
    canDeleteCaseStudies: true,
    canViewInsights: true,
    canCreateInsights: true,
    canEditInsights: true,
    canDeleteInsights: true,
    canViewTeamMembers: true,
    canManageTeamMembers: true,
    canViewWhatsApp: true,
    canManageWhatsApp: true,
    canViewBackups: true,
    canManageBackups: true,
    canManageUsers: true,
    canViewUsers: true,
    canViewAnalytics: true,
    canViewDatabase: true,
    canManageSettings: true,
    canViewActivityLogs: true,
    canViewContent: true,
    canManageContent: true,
  },
  [Role.MODERATOR]: {
    canViewLeads: true,
    canManageLeads: true,
    canViewCaseStudies: true,
    canCreateCaseStudies: true,
    canEditCaseStudies: true,
    canDeleteCaseStudies: true,
    canViewInsights: true,
    canCreateInsights: true,
    canEditInsights: true,
    canDeleteInsights: true,
    canViewTeamMembers: true,
    canManageTeamMembers: true,
    canViewWhatsApp: true,
    canManageWhatsApp: true,
    canViewBackups: false,
    canManageBackups: false,
    canManageUsers: false,
    canViewUsers: false,
    canViewAnalytics: true,
    canViewDatabase: false,
    canManageSettings: false,
    canViewActivityLogs: false,
    canViewContent: true,
    canManageContent: true,
  },
  [Role.EDITOR]: {
    canViewLeads: true,
    canManageLeads: false,
    canViewCaseStudies: true,
    canCreateCaseStudies: true,
    canEditCaseStudies: true,
    canDeleteCaseStudies: false,
    canViewInsights: true,
    canCreateInsights: true,
    canEditInsights: true,
    canDeleteInsights: false,
    canViewTeamMembers: true,
    canManageTeamMembers: true,
    canViewWhatsApp: true,
    canManageWhatsApp: false,
    canViewBackups: false,
    canManageBackups: false,
    canManageUsers: false,
    canViewUsers: false,
    canViewAnalytics: true,
    canViewDatabase: false,
    canManageSettings: false,
    canViewActivityLogs: false,
    canViewContent: true,
    canManageContent: true,
  },
  [Role.VIEWER]: {
    canViewLeads: true,
    canManageLeads: false,
    canViewCaseStudies: true,
    canCreateCaseStudies: false,
    canEditCaseStudies: false,
    canDeleteCaseStudies: false,
    canViewInsights: true,
    canCreateInsights: false,
    canEditInsights: false,
    canDeleteInsights: false,
    canViewTeamMembers: true,
    canManageTeamMembers: false,
    canViewWhatsApp: true,
    canManageWhatsApp: false,
    canViewBackups: false,
    canManageBackups: false,
    canManageUsers: false,
    canViewUsers: false,
    canViewAnalytics: true,
    canViewDatabase: false,
    canManageSettings: false,
    canViewActivityLogs: false,
    canViewContent: true,
    canManageContent: false,
  },
  [Role.CLIENT]: {
    canViewLeads: false,
    canManageLeads: false,
    canViewCaseStudies: false,
    canCreateCaseStudies: false,
    canEditCaseStudies: false,
    canDeleteCaseStudies: false,
    canViewInsights: false,
    canCreateInsights: false,
    canEditInsights: false,
    canDeleteInsights: false,
    canViewTeamMembers: false,
    canManageTeamMembers: false,
    canViewWhatsApp: false,
    canManageWhatsApp: false,
    canViewBackups: false,
    canManageBackups: false,
    canManageUsers: false,
    canViewUsers: false,
    canViewAnalytics: false,
    canViewDatabase: false,
    canManageSettings: false,
    canViewActivityLogs: false,
    canViewContent: false,
    canManageContent: false,
  },
};

/**
 * Get permissions for a role
 */
export function getPermissions(role: Role): Permission {
  return rolePermissions[role] || rolePermissions[Role.CLIENT];
}

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: Role, permission: keyof Permission): boolean {
  const permissions = getPermissions(role);
  return permissions[permission] || false;
}

