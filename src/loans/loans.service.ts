import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { BooksService } from '../books/books.service';
import { MembersService } from '../members/members.service';
import { CreateLoanDto } from './dto/create-loan.dto';
import { isActive, Loan, MAX_ACTIVE_LOANS_PER_MEMBER } from './interfaces/loan.interface';

@Injectable()
export class LoansService {
  private readonly logger = new Logger(LoansService.name);

  private readonly loans: Loan[] = [];
  private sequence = 1;

  constructor(
    private readonly booksService: BooksService,
    private readonly membersService: MembersService,
  ) {}

  findAll(): Loan[] {
    this.logger.log(`Mengambil seluruh transaksi peminjaman (total: ${this.loans.length})`);
    return this.loans;
  }

  findOne(id: number): Loan {
    const loan = this.loans.find((item) => item.id === id);
    if (!loan) {
      this.logger.warn(`Peminjaman dengan id #${id} tidak ditemukan`);
      throw new NotFoundException(`Peminjaman dengan id #${id} tidak ditemukan`);
    }
    return loan;
  }

  findByMember(memberId: number): Loan[] {
    const member = this.membersService.findOne(memberId);
    return this.loans.filter((loan) => loan.memberId === member.id);
  }

  findActiveByMember(memberId: number): Loan[] {
    const member = this.membersService.findOne(memberId);
    const activeLoans = this.loans.filter((loan) => loan.memberId === member.id && isActive(loan));

    this.logger.log(
      `Anggota #${memberId} "${member.name}" memiliki ${activeLoans.length} peminjaman aktif`,
    );
    return activeLoans;
  }

  create(createLoanDto: CreateLoanDto): Loan {
    const { bookId, memberId } = createLoanDto;

    // (1) & (2) Propagasi 404 dari modul lain melalui DI
    const book = this.booksService.findOne(bookId);
    const member = this.membersService.findOne(memberId);

    // (3) Batas maksimal 3 peminjaman aktif
    const activeLoans = this.loans.filter((loan) => loan.memberId === member.id && isActive(loan));
    if (activeLoans.length >= MAX_ACTIVE_LOANS_PER_MEMBER) {
      this.logger.warn(
        `Ditolak: anggota #${memberId} "${member.name}" sudah memiliki ${activeLoans.length} peminjaman aktif`,
      );
      throw new BadRequestException(
        `Anggota "${member.name}" (id #${memberId}) telah mencapai batas maksimal ${MAX_ACTIVE_LOANS_PER_MEMBER} peminjaman aktif`,
      );
    }

    // (4) Stok harus > 0
    if (book.stock <= 0) {
      this.logger.warn(`Ditolak: stok buku #${bookId} "${book.title}" habis`);
      throw new BadRequestException(
        `Stok buku "${book.title}" habis, peminjaman tidak dapat diproses`,
      );
    }

    // (5) Efek samping hanya terjadi setelah seluruh validasi lolos
    this.booksService.decreaseStock(book.id, 1);

    const loan: Loan = {
      id: this.sequence++,
      bookId: book.id,
      memberId: member.id,
      loanDate: new Date(),
      returnDate: null,
    };
    this.loans.push(loan);

    this.logger.log(`Peminjaman #${loan.id} dibuat: buku "${book.title}" oleh "${member.name}"`);
    return loan;
  }

  returnLoan(id: number): Loan {
    const loan = this.findOne(id);

    if (loan.returnDate !== null) {
      this.logger.warn(`Peminjaman #${id} sudah dikembalikan sebelumnya`);
      throw new BadRequestException(
        `Peminjaman #${id} sudah dikembalikan pada ${loan.returnDate.toISOString()}`,
      );
    }

    loan.returnDate = new Date();
    const book = this.booksService.increaseStock(loan.bookId, 1);

    this.logger.log(`Peminjaman #${id} dikembalikan; stok buku #${book.id} kini ${book.stock}`);
    return loan;
  }
}
