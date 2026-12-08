import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

const request = require('supertest');

describe('Perpustakaan Digital (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /books mengembalikan tiga buku seed', async () => {
    const res = await request(app.getHttpServer()).get('/books').expect(200);

    expect(res.body).toHaveLength(3);
    expect(res.body[0]).toMatchObject({ id: 1, title: 'Clean Code', stock: 3 });
  });

  it('GET /books/99 mengembalikan 404', async () => {
    const res = await request(app.getHttpServer()).get('/books/99').expect(404);

    expect(res.body.message).toBe('Buku dengan id #99 tidak ditemukan');
  });

  it('GET /books/abc mengembalikan 400 dari ParseIntPipe', async () => {
    await request(app.getHttpServer()).get('/books/abc').expect(400);
  });

  it('POST /books menolak stok negatif dengan 400', async () => {
    const res = await request(app.getHttpServer())
      .post('/books')
      .send({ title: 'Buku Stok Negatif', author: 'Penulis Uji', isbn: '978-0000000099', stock: -5 })
      .expect(400);

    expect(res.body.message).toContain('stock tidak boleh bernilai negatif');
  });

  it('POST /loans membuat peminjaman dan mengurangi stok', async () => {
    const res = await request(app.getHttpServer())
      .post('/loans')
      .send({ bookId: 1, memberId: 1 })
      .expect(201);

    expect(res.body).toMatchObject({ id: 1, bookId: 1, memberId: 1, returnDate: null });

    const book = await request(app.getHttpServer()).get('/books/1').expect(200);
    expect(book.body.stock).toBe(2);
  });

  it('POST /loans meneruskan 404 untuk buku yang tidak ada', async () => {
    const res = await request(app.getHttpServer())
      .post('/loans')
      .send({ bookId: 99, memberId: 1 })
      .expect(404);

    expect(res.body.message).toBe('Buku dengan id #99 tidak ditemukan');
  });

  it('PATCH /loans/:id/return mengembalikan buku dan memulihkan stok', async () => {
    const loan = await request(app.getHttpServer())
      .post('/loans')
      .send({ bookId: 1, memberId: 1 })
      .expect(201);

    const kembali = await request(app.getHttpServer())
      .patch(`/loans/${loan.body.id}/return`)
      .expect(200);
    expect(typeof kembali.body.returnDate).toBe('string');

    const book = await request(app.getHttpServer()).get('/books/1').expect(200);
    expect(book.body.stock).toBe(3);
  });
});
