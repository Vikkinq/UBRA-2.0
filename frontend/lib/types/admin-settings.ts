export type SystemSettingType = "string" | "json" | "boolean" | "integer";

export type SystemSettingRecord = {
  id: number;
  category: string;
  name: string;
  value: string | DocumentNumberScheme | boolean | number | null;
  type: SystemSettingType;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export type DocumentNumberScheme = {
  entity: string;
  label: string;
  prefix: string;
  separator: string;
  include_year: boolean;
  sequence_padding: number;
  reset_yearly: boolean;
};

export type SystemSettingsListResponse = {
  data: SystemSettingRecord[];
};