import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateBookDto {
  @IsString({ message: 'title harus berupa teks' })
  @IsNotEmpty({ message: 'title tidak boleh kosong' })
  @MaxLength(150, { message: 'title maksimal 150 karakter' })
  title!: string;

  @IsString({ message: 'author harus berupa teks' })
  @IsNotEmpty({ message: 'author tidak boleh kosong' })
  @MaxLength(100, { message: 'author maksimal 100 karakter' })
  author!: string;

  @IsString({ message: 'isbn harus berupa teks' })
  @IsNotEmpty({ message: 'isbn tidak boleh kosong' })
  isbn!: string;

  @IsInt({ message: 'stock harus berupa bilangan bulat' })
  @Min(0, { message: 'stock tidak boleh bernilai negatif' })
  @Max(10000, { message: 'stock maksimal 10000' })
  stock!: number;
}
