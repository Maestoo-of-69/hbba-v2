// Mirrors ZONE_DEFINITIONS and RED_FLAG_DEFINITIONS in apps/api (the API validates them).
export const ZONES = [
  { id: "head", label: "Голова", full: "Голова / Виски / Затылок" },
  { id: "neck", label: "Шея", full: "Шея / Шейный отдел" },
  { id: "shoulders_arms", label: "Плечи и руки", full: "Плечи / Руки" },
  { id: "chest", label: "Грудная клетка", full: "Грудная клетка" },
  { id: "abdomen", label: "Живот", full: "Живот" },
  { id: "lower_back", label: "Поясница", full: "Поясница / Крестец" },
  { id: "pelvis", label: "Таз", full: "Таз / Тазобедренный сустав" },
  { id: "knees_legs", label: "Колени и ноги", full: "Колени / Ноги" },
  { id: "ankles_feet", label: "Стопы", full: "Голеностоп / Стопа" },
] as const;

export type ZoneId = (typeof ZONES)[number]["id"];

export const RED_FLAGS = [
  { id: "limb_weakness", label: "Онемение или нарастающая слабость в конечностях" },
  { id: "dizziness_nausea", label: "Сильное головокружение, тошнота или потемнение в глазах" },
  { id: "acute_breathing", label: "Резкая боль при вдохе, выдохе или нагрузке" },
  { id: "chest_pressure", label: "Давящая боль за грудиной или нехватка воздуха" },
  { id: "face_asymmetry", label: "Внезапная асимметрия лица или нарушение речи" },
  { id: "loss_consciousness", label: "Потеря сознания или спутанность" },
] as const;

export const zoneLabel = (id: string): string => ZONES.find((zone) => zone.id === id)?.label ?? id;
