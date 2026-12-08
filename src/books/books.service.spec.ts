import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { BooksService } from './books.service';

describe('BooksService', () => {
  let service: BooksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BooksService],
    }).compile();

    service = module.get<BooksService>(BooksService);
  });

  it('mengembalikan tiga buku seed', () => {
    const books = service.findAll();
    expect(books).toHaveLength(3);
    expect(books[0].title).toBe('Clean Code');
  });

  it('menemukan buku berdasarkan id', () => {
    expect(service.findOne(2).title).toBe('Designing Data-Intensive Applications');
  });

  it('melempar NotFoundException bila buku tidak ada', () => {
    expect(() => service.findOne(99)).toThrow(NotFoundException);
  });

  it('menambah buku dengan id berurutan', () => {
    const book = service.create({
      title: 'The Pragmatic Programmer',
      author: 'Andrew Hunt',
      isbn: '978-0201616224',
      stock: 2,
    });

    expect(book.id).toBe(4);
    expect(service.findAll()).toHaveLength(4);
  });

  it('menolak ISBN duplikat dengan BadRequestException', () => {
    expect(() =>
      service.create({
        title: 'Clean Code Duplikat',
        author: 'Robert C. Martin',
        isbn: '978-0132350884',
        stock: 1,
      }),
    ).toThrow(BadRequestException);
  });

  it('memperbarui field secara parsial', () => {
    const book = service.update(2, { stock: 7 });
    expect(book.stock).toBe(7);
    expect(book.title).toBe('Designing Data-Intensive Applications');
  });

  it('menghapus buku dan mengembalikan penanda', () => {
    expect(service.remove(3)).toEqual({ id: 3, deleted: true });
    expect(() => service.findOne(3)).toThrow(NotFoundException);
  });

  it('menurunkan dan menaikkan stok', () => {
    expect(service.decreaseStock(1, 1).stock).toBe(2);
    expect(service.increaseStock(1, 1).stock).toBe(3);
  });

  it('menolak decreaseStock melebihi stok tersedia', () => {
    expect(() => service.decreaseStock(3, 1)).toThrow(BadRequestException);
  });
});
