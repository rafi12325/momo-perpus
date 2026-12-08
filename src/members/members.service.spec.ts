import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MembersService } from './members.service';

describe('MembersService', () => {
  let service: MembersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MembersService],
    }).compile();

    service = module.get<MembersService>(MembersService);
  });

  it('mengembalikan tiga anggota seed', () => {
    expect(service.findAll()).toHaveLength(3);
  });

  it('menemukan anggota berdasarkan id', () => {
    expect(service.findOne(1).name).toBe('Budi Santoso');
  });

  it('melempar NotFoundException bila anggota tidak ada', () => {
    expect(() => service.findOne(99)).toThrow(NotFoundException);
  });

  it('menambah anggota baru dengan id berurutan', () => {
    const member = service.create({
      name: 'Dewi Lestari',
      email: 'dewi.lestari@example.com',
      memberType: 'MAHASISWA',
    });

    expect(member.id).toBe(4);
  });

  it('menolak email duplikat', () => {
    service.create({
      name: 'Dewi Lestari',
      email: 'dewi.lestari@example.com',
      memberType: 'MAHASISWA',
    });

    expect(() =>
      service.create({
        name: 'Dewi Lain',
        email: 'DEWI.LESTARI@example.com',
        memberType: 'UMUM',
      }),
    ).toThrow(BadRequestException);
  });

  it('melempar BadRequestException untuk memberType tak dikenal', () => {
    expect(() =>
      service.create({
        name: 'Tipe Salah',
        email: 'tipe.salah@example.com',
        memberType: 'ALUMNI' as never,
      }),
    ).toThrow(BadRequestException);
  });
});
