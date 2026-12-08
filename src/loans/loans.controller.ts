import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { LoansService } from './loans.service';
import { CreateLoanDto } from './dto/create-loan.dto';
import { Loan } from './interfaces/loan.interface';

@Controller('loans')
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  @Get()
  findAll(): Loan[] {
    return this.loansService.findAll();
  }

  // Route paling spesifik didahulukan agar "member" tidak dibaca sebagai :id
  @Get('member/:memberId/active')
  findActiveByMember(@Param('memberId', ParseIntPipe) memberId: number): Loan[] {
    return this.loansService.findActiveByMember(memberId);
  }

  @Get('member/:memberId')
  findByMember(@Param('memberId', ParseIntPipe) memberId: number): Loan[] {
    return this.loansService.findByMember(memberId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Loan {
    return this.loansService.findOne(id);
  }

  @Post()
  create(@Body() createLoanDto: CreateLoanDto): Loan {
    return this.loansService.create(createLoanDto);
  }

  @Patch(':id/return')
  returnLoan(@Param('id', ParseIntPipe) id: number): Loan {
    return this.loansService.returnLoan(id);
  }
}
