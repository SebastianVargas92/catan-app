import { IsArray, IsString, IsUUID, ArrayNotEmpty } from 'class-validator';

export class CreateTournamentDto {
  @IsString()
  name!: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('all', { each: true })
  userIds!: string[];
}
