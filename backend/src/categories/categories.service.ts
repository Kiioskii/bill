import { Injectable } from '@nestjs/common';
import { supabase } from 'src/config/supabase';
import { toHttpError } from 'src/common/http-errors';
import type { CategoryRow } from 'src/config/db.types';

@Injectable()
export class CategoriesService {
  async addCategory(dto: {
    userId: string;
    name: string;
    icon: string;
    color: string;
  }): Promise<CategoryRow> {
    try {
      const { data, error } = await supabase
        .from('categories')
        .insert([
          {
            user_id: dto.userId,
            name: dto.name,
            icon: dto.icon,
            color: dto.color,
          },
        ])
        .select()
        .single<CategoryRow>();

      // Wcześniej błąd Supabase był ignorowany i API zwracało 201 z category: null
      if (error || !data) throw error ?? new Error('No category returned');

      return data;
    } catch (err: unknown) {
      throw toHttpError(err, 'Create new category failed');
    }
  }

  async getCategoryList(userId: string): Promise<CategoryRow[]> {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId);

      if (error) throw error;

      return (data ?? []) as CategoryRow[];
    } catch (err: unknown) {
      throw toHttpError(err, 'Get category list failed');
    }
  }
}
