import { IsEmail, MaxLength } from 'class-validator';

export class RequestSignInLinkDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;
}
