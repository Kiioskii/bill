import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EditDocumentDto } from 'src/documents/dto/edit-document-dto';
import { CreateQuizDto } from 'src/quizzes/dto/create-quiz-dto';
import { MakeProgressQueryDto } from 'src/quizzes/dto/quiz-requests.dto';
import { GetDocumentQueryDto } from 'src/documents/dto/document-query.dto';

const errorsFor = async <T extends object>(cls: new () => T, plain: object) =>
  (await validate(plainToInstance(cls, plain))).map((e) => e.property);

describe('Walidacja DTO (Bill fix pkt 10, 12, 14)', () => {
  it.each(['user_id', 'file_id', 'id'])(
    'EditDocumentDto odrzuca kolumnę %s',
    async (column) => {
      expect(
        await errorsFor(EditDocumentDto, {
          documentId: 'd1',
          column,
          value: 'x',
        }),
      ).toContain('column');
    },
  );

  it('EditDocumentDto przyjmuje zmianę nazwy', async () => {
    expect(
      await errorsFor(EditDocumentDto, {
        documentId: 'd1',
        column: 'name',
        value: 'Nowa',
      }),
    ).toEqual([]);
  });

  it('CreateQuizDto odrzuca fileIds, które nie są UUID (command injection)', async () => {
    expect(
      await errorsFor(CreateQuizDto, {
        title: 't',
        description: '',
        fileIds: ['x"; touch /tmp/pwned; "'],
        questionsCount: 'Auto',
        difficulty: 'easy',
        color: null,
        icon: null,
      }),
    ).toEqual(['fileIds']);
  });

  it('GetDocumentQueryDto odrzuca path traversal w fileId', async () => {
    expect(
      await errorsFor(GetDocumentQueryDto, { fileId: '../../etc/passwd' }),
    ).toEqual(['fileId']);
  });

  it('MakeProgressQueryDto konwertuje liczbę z query i odrzuca tekst', async () => {
    expect(
      await errorsFor(MakeProgressQueryDto, { quizId: 'q1', progress: '3' }),
    ).toEqual([]);
    expect(
      await errorsFor(MakeProgressQueryDto, { quizId: 'q1', progress: 'abc' }),
    ).toEqual(['progress']);
  });
});
