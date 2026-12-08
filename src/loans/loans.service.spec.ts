import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { BooksService } from '../books/books.service';
import { MembersService } from '../members/members.service';
import { LoansService } from './loans.service';

describe('LoansService', () => {
  let service: LoansService;
  let booksService: BooksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LoansService, BooksService, MembersService],
    }).compile();

    service = module.get<LoansService>(LoansService);
    booksService = module.get<BooksService>(BooksService);
  });

  it('dimulai tanpa transaksi', () => {
    expect(service.findAll()).toHaveLength(0);
  });

  it('membuat peminjaman dan mengurangi stok', () => {
    const loan = service.create({ bookId: 1, memberId: 1 });

    expect(loan.id).toBe(1);
    expect(loan.returnDate).toBeNull();
    expect(booksService.findOne(1).stock).toBe(2);
  });

  it('meneruskan NotFoundException dari BooksService', () => {
    expect(() => service.create({ bookId: 99, memberId: 1 })).toThrow(NotFoundException);
  });

  it('meneruskan NotFoundException dari MembersService', () => {
    expect(() => service.create({ bookId: 1, memberId: 99 })).toThrow(NotFoundException);
  });

  it('menolak peminjaman bila stok habis', () => {
    expect(() => service.create({ bookId: 3, memberId: 2 })).toThrow(BadRequestException);
  });

  it('menolak peminjaman keempat tanpa mengubah stok', () => {
    service.create({ bookId: 1, memberId: 1 });
    service.create({ bookId: 1, memberId: 1 });
    service.create({ bookId: 1, memberId: 1 });

    expect(() => service.create({ bookId: 1, memberId: 1 })).toThrow(BadRequestException);
    expect(service.findActiveByMember(1)).toHaveLength(3);
    expect(booksService.findOne(1).stock).toBe(0);
  });

  it('mengembalikan buku dan memulihkan stok', () => {
    const loan = service.create({ bookId: 1, memberId: 1 });
    const returned = service.returnLoan(loan.id);

    expect(returned.returnDate instanceof Date).toBe(true);
    expect(booksService.findOne(1).stock).toBe(3);
  });

  it('menolak pengembalian ganda', () => {
    const loan = service.create({ bookId: 1, memberId: 1 });
    service.returnLoan(loan.id);

    expect(() => service.returnLoan(loan.id)).toThrow(BadRequestException);
    expect(booksService.findOne(1).stock).toBe(3);
  });

  it('memisahkan daftar aktif dan riwayat anggota', () => {
    const pertama = service.create({ bookId: 1, memberId: 1 });
    service.create({ bookId: 1, memberId: 1 });
    service.returnLoan(pertama.id);

    expect(service.findByMember(1)).toHaveLength(2);
    expect(service.findActiveByMember(1)).toHaveLength(1);
  });
});
