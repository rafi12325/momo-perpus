export const MEMBER_TYPES = ['MAHASISWA', 'DOSEN', 'UMUM'] as const;

export type MemberType = (typeof MEMBER_TYPES)[number];

export interface Member {
  id: number;
  name: string;
  email: string;
  memberType: MemberType;
}
