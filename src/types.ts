export interface Elector {
  id: string;
  electorNameKn: string;
  electorNameEn: string;
  relationNameKn: string;
  relationNameEn: string;
  relationType: 'Father' | 'Husband' | 'Mother' | 'Other';
  houseNumber: string;
  age: number;
  gender: 'Male' | 'Female' | 'Third Gender';
  epicNumber: string;
  partNumber: string;
  serialNumber: number;
  pollingStation: string;
  assemblyConstituency: string;
  district: string;
  taluk: string;
  village: string;
  photoUrl?: string;
  ocrScore?: number; // confidence score
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: 'Admin' | 'DataEntry' | 'SearchUser';
  status: 'Active' | 'Inactive';
  lastLogin?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  username: string;
  role: string;
  action: string; // e.g., 'SEARCH', 'UPLOAD', 'EXPORT', 'EDIT_RECORD', 'DELETE_RECORD'
  details: string;
  ipAddress?: string;
}

export interface SearchQuery {
  englishName?: string;
  kannadaName?: string;
  fatherName?: string;
  houseNumber?: string;
  epicNumber?: string;
  ageMin?: number;
  ageMax?: number;
  gender?: string;
  village?: string;
  pollingStation?: string;
  partNumber?: string;
}

export interface UploadedFile {
  id: string;
  filename: string;
  originalName: string;
  uploadDate: string;
  status: 'Pending' | 'Processing' | 'Completed' | 'Failed';
  totalRecordsExtracted?: number;
  errorMessage?: string;
  fileSize: number;
}
