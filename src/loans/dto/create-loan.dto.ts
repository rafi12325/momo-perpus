import { IsInt, Min } from 'class-validator';

export class CreateLoanDto {
  @IsInt({ message: 'bookId harus berupa bilangan bulat' })
  @Min(1, { message: 'bookId minimal 1' })
  bookId!: number;

  @IsInt({ message: 'memberId harus berupa bilangan bulat' })
  @Min(1, { message: 'memberId minimal 1' })
  memberId!: number;
}
