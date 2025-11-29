import { supabase } from "@/integrations/supabase/client";

export const mongoService = {
  async create(collection: string, data: any) {
    const { data: result, error } = await supabase.functions.invoke('mongo-create', {
      body: { collection, data }
    });
    if (error) throw error;
    return result;
  },

  async read(collection: string, query = {}, limit = 100) {
    const { data, error } = await supabase.functions.invoke('mongo-read', {
      body: { collection, query, limit }
    });
    if (error) throw error;
    return data;
  },

  async update(collection: string, query: any, update: any) {
    const { data, error } = await supabase.functions.invoke('mongo-update', {
      body: { collection, query, update }
    });
    if (error) {
      console.log(error);
      throw error;
    }
    return data;
  },

  async delete(collection: string, query: any) {
    const { data, error } = await supabase.functions.invoke('mongo-delete', {
      body: { collection, query }
    });
    if (error) throw error;
    return data;
  }
};
