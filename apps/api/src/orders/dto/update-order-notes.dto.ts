import { IsString, MaxLength } from 'class-validator';

export class UpdateOrderNotesDto {
  /** An empty string clears the note. */
  @IsString()
  @MaxLength(2000)
  notes: string;
}
