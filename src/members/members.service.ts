import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Member, MEMBER_TYPES } from './interfaces/member.interface';
import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';

@Injectable()
export class MembersService {
  private readonly logger = new Logger(MembersService.name);

  private readonly members: Member[] = [
    {
      id: 1,
      name: 'Budi Santoso',
      email: 'budi.santoso@example.com',
      memberType: 'MAHASISWA',
    },
    {
      id: 2,
      name: 'Siti Aminah',
      email: 'siti.aminah@example.com',
      memberType: 'DOSEN',
    },
    {
      id: 3,
      name: 'Agus Prakoso',
      email: 'agus.prakoso@example.com',
      memberType: 'UMUM',
    },
  ];

  private sequence = this.members.length + 1;

  findAll(): Member[] {
    this.logger.log(`Mengambil seluruh daftar anggota (total: ${this.members.length})`);
    return this.members;
  }

  findOne(id: number): Member {
    const member = this.members.find((item) => item.id === id);
    if (!member) {
      this.logger.warn(`Anggota dengan id #${id} tidak ditemukan`);
      throw new NotFoundException(`Anggota dengan id #${id} tidak ditemukan`);
    }
    return member;
  }

  findByEmail(email: string): Member | undefined {
    const normalized = email.trim().toLowerCase();
    return this.members.find((item) => item.email.toLowerCase() === normalized);
  }

  create(createMemberDto: CreateMemberDto): Member {
    this.assertMemberType(createMemberDto.memberType);

    const duplicate = this.findByEmail(createMemberDto.email);
    if (duplicate) {
      this.logger.warn(`Percobaan menambah email duplikat: ${createMemberDto.email}`);
      throw new BadRequestException(
        `Email ${createMemberDto.email} sudah terdaftar atas nama "${duplicate.name}"`,
      );
    }

    const member: Member = {
      id: this.sequence++,
      ...createMemberDto,
    };
    this.members.push(member);

    this.logger.log(
      `Anggota baru ditambahkan: #${member.id} "${member.name}" (${member.memberType})`,
    );
    return member;
  }

  update(id: number, updateMemberDto: UpdateMemberDto): Member {
    const member = this.findOne(id);

    if (updateMemberDto.memberType !== undefined) {
      this.assertMemberType(updateMemberDto.memberType);
      member.memberType = updateMemberDto.memberType;
    }

    if (updateMemberDto.email !== undefined && updateMemberDto.email !== member.email) {
      const duplicate = this.findByEmail(updateMemberDto.email);
      if (duplicate && duplicate.id !== id) {
        throw new BadRequestException(
          `Email ${updateMemberDto.email} sudah terdaftar atas nama "${duplicate.name}"`,
        );
      }
      member.email = updateMemberDto.email;
    }

    if (updateMemberDto.name !== undefined) member.name = updateMemberDto.name;

    this.logger.log(`Anggota #${id} berhasil diperbarui`);
    return member;
  }

  remove(id: number): { id: number; deleted: boolean } {
    const index = this.members.findIndex((item) => item.id === id);
    if (index === -1) {
      this.logger.warn(`Gagal menghapus: anggota #${id} tidak ditemukan`);
      throw new NotFoundException(`Anggota dengan id #${id} tidak ditemukan`);
    }

    this.members.splice(index, 1);
    this.logger.log(`Anggota #${id} berhasil dihapus dari keanggotaan`);
    return { id, deleted: true };
  }

  private assertMemberType(memberType: string): void {
    if (!(MEMBER_TYPES as readonly string[]).includes(memberType)) {
      throw new BadRequestException(
        `memberType harus salah satu dari: ${MEMBER_TYPES.join(', ')}`,
      );
    }
  }
}
