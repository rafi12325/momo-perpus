import { Module } from '@nestjs/common';
import { BooksModule } from './books/books.module';
import { MembersModule } from './members/members.module';
import { LoansModule } from './loans/loans.module';

@Module({
  imports: [BooksModule, MembersModule, LoansModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
