import { IsEmail, IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { MEMBER_TYPES, MemberType } from '../interfaces/member.interface';

export class CreateMemberDto {
  @IsString({ message: 'name harus berupa teks' })
  @IsNotEmpty({ message: 'name tidak boleh kosong' })
  @MaxLength(100, { message: 'name maksimal 100 karakter' })
  name!: string;

  @IsEmail({}, { message: 'email tidak valid' })
  email!: string;

  @IsIn(MEMBER_TYPES as unknown as string[], {
    message: `memberType harus salah satu dari: ${MEMBER_TYPES.join(', ')}`,
  })
  memberType!: MemberType;
}
