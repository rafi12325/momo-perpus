import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Book } from './interfaces/book.interface';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

@Injectable()
export class BooksService {
  private readonly logger = new Logger(BooksService.name);

  private readonly books: Book[] = [
    {
      id: 1,
      title: 'Clean Code',
      author: 'Robert C. Martin',
      isbn: '978-0132350884',
      stock: 3,
    },
    {
      id: 2,
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      isbn: '978-1449373320',
      stock: 2,
    },
    {
      id: 3,
      title: 'Refactoring',
      author: 'Martin Fowler',
      isbn: '978-0134757599',
      stock: 0,
    },
  ];

  private sequence = this.books.length + 1;

  findAll(): Book[] {
    this.logger.log(`Mengambil seluruh daftar buku (total: ${this.books.length})`);
    return this.books;
  }

  findOne(id: number): Book {
    const book = this.books.find((item) => item.id === id);
    if (!book) {
      this.logger.warn(`Buku dengan id #${id} tidak ditemukan`);
      throw new NotFoundException(`Buku dengan id #${id} tidak ditemukan`);
    }
    return book;
  }

  findByIsbn(isbn: string): Book | undefined {
    return this.books.find((item) => item.isbn === isbn);
  }

  create(createBookDto: CreateBookDto): Book {
    const duplicate = this.books.find((item) => item.isbn === createBookDto.isbn);
    if (duplicate) {
      this.logger.warn(`Percobaan menambah ISBN duplikat: ${createBookDto.isbn}`);
      throw new BadRequestException(
        `ISBN ${createBookDto.isbn} sudah terdaftar pada buku "${duplicate.title}"`,
      );
    }

    const book: Book = {
      id: this.sequence++,
      ...createBookDto,
    };
    this.books.push(book);

    this.logger.log(
      `Buku baru ditambahkan: #${book.id} "${book.title}" (stok: ${book.stock})`,
    );
    return book;
  }

  update(id: number, updateBookDto: UpdateBookDto): Book {
    const book = this.findOne(id);

    if (updateBookDto.isbn !== undefined && updateBookDto.isbn !== book.isbn) {
      const duplicate = this.books.find(
        (item) => item.id !== id && item.isbn === updateBookDto.isbn,
      );
      if (duplicate) {
        throw new BadRequestException(`ISBN ${updateBookDto.isbn} sudah digunakan buku lain`);
      }
      book.isbn = updateBookDto.isbn;
    }

    if (updateBookDto.title !== undefined) book.title = updateBookDto.title;
    if (updateBookDto.author !== undefined) book.author = updateBookDto.author;
    if (updateBookDto.stock !== undefined) book.stock = updateBookDto.stock;

    this.logger.log(`Buku #${id} berhasil diperbarui`);
    return book;
  }

  remove(id: number): { id: number; deleted: boolean } {
    const index = this.books.findIndex((item) => item.id === id);
    if (index === -1) {
      this.logger.warn(`Gagal menghapus: buku #${id} tidak ditemukan`);
      throw new NotFoundException(`Buku dengan id #${id} tidak ditemukan`);
    }

    this.books.splice(index, 1);
    this.logger.log(`Buku #${id} berhasil dihapus dari koleksi`);
    return { id, deleted: true };
  }

  decreaseStock(bookId: number, quantity = 1): Book {
    const book = this.findOne(bookId);
    if (book.stock < quantity) {
      this.logger.warn(
        `Stok tidak mencukupi untuk buku #${bookId}: tersedia ${book.stock}, diminta ${quantity}`,
      );
      throw new BadRequestException(
        `Stok buku "${book.title}" tidak mencukupi (tersedia: ${book.stock}, dibutuhkan: ${quantity})`,
      );
    }

    book.stock -= quantity;
    this.logger.log(
      `Stok buku #${bookId} "${book.title}" berkurang ${quantity} -> sisa ${book.stock}`,
    );
    return book;
  }

  increaseStock(bookId: number, quantity = 1): Book {
    const book = this.findOne(bookId);
    book.stock += quantity;
    this.logger.log(
      `Stok buku #${bookId} "${book.title}" bertambah ${quantity} -> total ${book.stock}`,
    );
    return book;
  }
}
