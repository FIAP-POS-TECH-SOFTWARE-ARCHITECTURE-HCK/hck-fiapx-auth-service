import { ApiProperty } from "@nestjs/swagger";
import { IsString, Length, MaxLength } from "class-validator";

export class CadastroDto {
	@ApiProperty({ minLength: 2, maxLength: 100, example: "Maria Silva" })
	@IsString()
	@Length(2, 100)
	nome!: string;

	@ApiProperty({ maxLength: 320, example: "maria@exemplo.com", description: "Gravado em minúsculas e sem espaços" })
	// Formato conferido por Email.criar depois do trim (aceita " Maria@Exemplo.com ").
	@IsString()
	@MaxLength(320)
	email!: string;

	@ApiProperty({ minLength: 8, maxLength: 72, example: "senha-forte-123" })
	@IsString()
	@Length(8, 72)
	senha!: string;
}
