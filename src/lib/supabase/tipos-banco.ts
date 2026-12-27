// Arquivo gerado automaticamente (npm run db:tipos). Não edite à mão.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.2'
  }
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "auditoria": {
                  Row: {
                    "acao": string,"antes": Json | null,"criado_em": string,"depois": Json | null,"dono_id": string | null,"id": number,"registro_id": string | null,"tabela": string,"usuario_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "acao": string,"antes"?: Json | null,"criado_em"?: string,"depois"?: Json | null,"dono_id"?: string | null,"id"?: never,"registro_id"?: string | null,"tabela": string,"usuario_id"?: string | null
                  }
                  Update: {
                    "acao"?: string,"antes"?: Json | null,"criado_em"?: string,"depois"?: Json | null,"dono_id"?: string | null,"id"?: never,"registro_id"?: string | null,"tabela"?: string,"usuario_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"configuracoes": {
                  Row: {
                    "atualizado_em": string,"aviso_aniversario": boolean,"aviso_atraso": boolean,"aviso_cadastro_incompleto": boolean,"aviso_fim_contrato": boolean,"aviso_fim_contrato_dias": number,"aviso_reajuste": boolean,"aviso_reajuste_meses": number,"aviso_vago": boolean,"aviso_vago_dias": number,"aviso_vencimento": boolean,"aviso_vencimento_dias": number,"chave_pix": string | null,"cobrar_juros": boolean,"cobrar_multa": boolean,"dias_carencia": number,"dono_id": string,"juros_mensal_percentual": number,"mensagem_cobranca": string,"multa_percentual": number
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"aviso_aniversario"?: boolean,"aviso_atraso"?: boolean,"aviso_cadastro_incompleto"?: boolean,"aviso_fim_contrato"?: boolean,"aviso_fim_contrato_dias"?: number,"aviso_reajuste"?: boolean,"aviso_reajuste_meses"?: number,"aviso_vago"?: boolean,"aviso_vago_dias"?: number,"aviso_vencimento"?: boolean,"aviso_vencimento_dias"?: number,"chave_pix"?: string | null,"cobrar_juros"?: boolean,"cobrar_multa"?: boolean,"dias_carencia"?: number,"dono_id": string,"juros_mensal_percentual"?: number,"mensagem_cobranca"?: string,"multa_percentual"?: number
                  }
                  Update: {
                    "atualizado_em"?: string,"aviso_aniversario"?: boolean,"aviso_atraso"?: boolean,"aviso_cadastro_incompleto"?: boolean,"aviso_fim_contrato"?: boolean,"aviso_fim_contrato_dias"?: number,"aviso_reajuste"?: boolean,"aviso_reajuste_meses"?: number,"aviso_vago"?: boolean,"aviso_vago_dias"?: number,"aviso_vencimento"?: boolean,"aviso_vencimento_dias"?: number,"chave_pix"?: string | null,"cobrar_juros"?: boolean,"cobrar_multa"?: boolean,"dias_carencia"?: number,"dono_id"?: string,"juros_mensal_percentual"?: number,"mensagem_cobranca"?: string,"multa_percentual"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "configuracoes_dono_id_fkey"
      columns: ["dono_id"]
isOneToOne: true
      referencedRelation: "perfis"
      referencedColumns: ["id"]
    }
                  ]
                },"contratos": {
                  Row: {
                    "atualizado_em": string,"caucao": number | null,"controle_desde": string,"criado_em": string,"data_fim": string | null,"data_inicio": string,"dia_vencimento": number,"dono_id": string,"encerrado_em": string | null,"id": string,"inquilino_id": string,"observacoes": string | null,"ultimo_reajuste_em": string | null,"unidade_id": string,"valor_aluguel": number
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"caucao"?: number | null,"controle_desde": string,"criado_em"?: string,"data_fim"?: string | null,"data_inicio": string,"dia_vencimento": number,"dono_id"?: string,"encerrado_em"?: string | null,"id"?: string,"inquilino_id": string,"observacoes"?: string | null,"ultimo_reajuste_em"?: string | null,"unidade_id": string,"valor_aluguel": number
                  }
                  Update: {
                    "atualizado_em"?: string,"caucao"?: number | null,"controle_desde"?: string,"criado_em"?: string,"data_fim"?: string | null,"data_inicio"?: string,"dia_vencimento"?: number,"dono_id"?: string,"encerrado_em"?: string | null,"id"?: string,"inquilino_id"?: string,"observacoes"?: string | null,"ultimo_reajuste_em"?: string | null,"unidade_id"?: string,"valor_aluguel"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "contratos_inquilino_id_dono_id_fkey"
      columns: ["inquilino_id","dono_id"]
isOneToOne: false
      referencedRelation: "inquilinos"
      referencedColumns: ["id","dono_id"]
    },{
      foreignKeyName: "contratos_unidade_id_dono_id_fkey"
      columns: ["unidade_id","dono_id"]
isOneToOne: false
      referencedRelation: "unidades"
      referencedColumns: ["id","dono_id"]
    }
                  ]
                },"imoveis": {
                  Row: {
                    "arquivado": boolean,"atualizado_em": string,"cidade": string | null,"criado_em": string,"dono_id": string,"endereco": string | null,"id": string,"nome": string,"observacoes": string | null,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "arquivado"?: boolean,"atualizado_em"?: string,"cidade"?: string | null,"criado_em"?: string,"dono_id"?: string,"endereco"?: string | null,"id"?: string,"nome": string,"observacoes"?: string | null,"tipo"?: string
                  }
                  Update: {
                    "arquivado"?: boolean,"atualizado_em"?: string,"cidade"?: string | null,"criado_em"?: string,"dono_id"?: string,"endereco"?: string | null,"id"?: string,"nome"?: string,"observacoes"?: string | null,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "imoveis_dono_id_fkey"
      columns: ["dono_id"]
isOneToOne: false
      referencedRelation: "perfis"
      referencedColumns: ["id"]
    }
                  ]
                },"imovel_extras": {
                  Row: {
                    "ativo": boolean,"criado_em": string,"descricao": string,"dono_id": string,"id": string,"imovel_id": string,"valor": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"criado_em"?: string,"descricao": string,"dono_id"?: string,"id"?: string,"imovel_id": string,"valor": number
                  }
                  Update: {
                    "ativo"?: boolean,"criado_em"?: string,"descricao"?: string,"dono_id"?: string,"id"?: string,"imovel_id"?: string,"valor"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "imovel_extras_imovel_id_dono_id_fkey"
      columns: ["imovel_id","dono_id"]
isOneToOne: false
      referencedRelation: "imoveis"
      referencedColumns: ["id","dono_id"]
    }
                  ]
                },"inquilinos": {
                  Row: {
                    "arquivado": boolean,"atualizado_em": string,"contato_emergencia_nome": string | null,"contato_emergencia_telefone": string | null,"cpf_cifrado": string | null,"cpf_final": string | null,"cpf_indice": string | null,"criado_em": string,"dono_id": string,"email": string | null,"id": string,"nome": string,"observacoes": string | null,"rg_cifrado": string | null,"telefone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "arquivado"?: boolean,"atualizado_em"?: string,"contato_emergencia_nome"?: string | null,"contato_emergencia_telefone"?: string | null,"cpf_cifrado"?: string | null,"cpf_final"?: string | null,"cpf_indice"?: string | null,"criado_em"?: string,"dono_id"?: string,"email"?: string | null,"id"?: string,"nome": string,"observacoes"?: string | null,"rg_cifrado"?: string | null,"telefone"?: string | null
                  }
                  Update: {
                    "arquivado"?: boolean,"atualizado_em"?: string,"contato_emergencia_nome"?: string | null,"contato_emergencia_telefone"?: string | null,"cpf_cifrado"?: string | null,"cpf_final"?: string | null,"cpf_indice"?: string | null,"criado_em"?: string,"dono_id"?: string,"email"?: string | null,"id"?: string,"nome"?: string,"observacoes"?: string | null,"rg_cifrado"?: string | null,"telefone"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquilinos_dono_id_fkey"
      columns: ["dono_id"]
isOneToOne: false
      referencedRelation: "perfis"
      referencedColumns: ["id"]
    }
                  ]
                },"pagamentos": {
                  Row: {
                    "atualizado_em": string,"competencia": string,"contrato_id": string,"criado_em": string,"dispensado": boolean,"dono_id": string,"encargos": number,"extras": NonNullable<Json>,"forma_pagamento": string | null,"id": string,"observacao": string | null,"pago_em": string | null,"valor_aluguel": number,"valor_pago": number | null,"valor_total": number | null,"vencimento": string
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"competencia": string,"contrato_id": string,"criado_em"?: string,"dispensado"?: boolean,"dono_id"?: string,"encargos"?: number,"extras"?: NonNullable<Json>,"forma_pagamento"?: string | null,"id"?: string,"observacao"?: string | null,"pago_em"?: string | null,"valor_aluguel": number,"valor_pago"?: number | null,"valor_total"?: never,"vencimento": string
                  }
                  Update: {
                    "atualizado_em"?: string,"competencia"?: string,"contrato_id"?: string,"criado_em"?: string,"dispensado"?: boolean,"dono_id"?: string,"encargos"?: number,"extras"?: NonNullable<Json>,"forma_pagamento"?: string | null,"id"?: string,"observacao"?: string | null,"pago_em"?: string | null,"valor_aluguel"?: number,"valor_pago"?: number | null,"valor_total"?: never,"vencimento"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pagamentos_contrato_id_dono_id_fkey"
      columns: ["contrato_id","dono_id"]
isOneToOne: false
      referencedRelation: "contratos"
      referencedColumns: ["id","dono_id"]
    }
                  ]
                },"perfis": {
                  Row: {
                    "criado_em": string,"email": string,"id": string,"nome": string,"situacao": string,"situacao_alterada_em": string | null,"situacao_alterada_por": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"email": string,"id": string,"nome": string,"situacao"?: string,"situacao_alterada_em"?: string | null,"situacao_alterada_por"?: string | null
                  }
                  Update: {
                    "criado_em"?: string,"email"?: string,"id"?: string,"nome"?: string,"situacao"?: string,"situacao_alterada_em"?: string | null,"situacao_alterada_por"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"reajustes": {
                  Row: {
                    "contrato_id": string,"criado_em": string,"data": string,"dono_id": string,"id": string,"observacao": string | null,"valor_anterior": number,"valor_novo": number
                  }
                  ComputedFields: never
                  Insert: {
                    "contrato_id": string,"criado_em"?: string,"data": string,"dono_id"?: string,"id"?: string,"observacao"?: string | null,"valor_anterior": number,"valor_novo": number
                  }
                  Update: {
                    "contrato_id"?: string,"criado_em"?: string,"data"?: string,"dono_id"?: string,"id"?: string,"observacao"?: string | null,"valor_anterior"?: number,"valor_novo"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "reajustes_contrato_id_dono_id_fkey"
      columns: ["contrato_id","dono_id"]
isOneToOne: false
      referencedRelation: "contratos"
      referencedColumns: ["id","dono_id"]
    }
                  ]
                },"unidades": {
                  Row: {
                    "arquivada": boolean,"atualizado_em": string,"criado_em": string,"dia_vencimento": number,"dono_id": string,"id": string,"identificacao": string,"imovel_id": string,"observacoes": string | null,"valor_aluguel": number
                  }
                  ComputedFields: never
                  Insert: {
                    "arquivada"?: boolean,"atualizado_em"?: string,"criado_em"?: string,"dia_vencimento"?: number,"dono_id"?: string,"id"?: string,"identificacao": string,"imovel_id": string,"observacoes"?: string | null,"valor_aluguel": number
                  }
                  Update: {
                    "arquivada"?: boolean,"atualizado_em"?: string,"criado_em"?: string,"dia_vencimento"?: number,"dono_id"?: string,"id"?: string,"identificacao"?: string,"imovel_id"?: string,"observacoes"?: string | null,"valor_aluguel"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "unidades_imovel_id_dono_id_fkey"
      columns: ["imovel_id","dono_id"]
isOneToOne: false
      referencedRelation: "imoveis"
      referencedColumns: ["id","dono_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "gerar_pagamentos":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"master_definir_situacao":
{ Args: { "p_situacao": string,"p_usuario": string }; Returns: undefined
                           },
"master_resumo_donos":
{ Args: Record<PropertyKey, never>; Returns: {
              "atrasados": number,"criado_em": string,"email": string,"id": string,"imoveis": number,"inquilinos": number,"master": boolean,"nome": string,"previsto_mes": number,"recebido_mes": number,"situacao": string,"unidades": number,"unidades_ocupadas": number
            }[]
                           },
"meu_acesso":
{ Args: Record<PropertyKey, never>; Returns: {
              "email": string,"id": string,"master": boolean,"nome": string,"precisa_2fa": boolean,"situacao": string
            }[]
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
