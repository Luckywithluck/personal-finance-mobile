// mobile/src/api/ai.ts
import { getApiClient } from './client';

export interface AIMessage {
  id: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  action_payload?: any;
  action_status?: string;
  created_at: string;
}

export interface AIConversation {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export async function sendChatMessage(message: string, conversationId?: number | null, provider?: string | null) {
  const client = await getApiClient();
  const res = await client.post('/api/ai/chat', {
    message,
    conversation_id: conversationId,
    provider,
  });
  return res.data;
}

export async function getConversations(): Promise<AIConversation[]> {
  const client = await getApiClient();
  const res = await client.get('/api/ai/conversations');
  return res.data;
}

export async function getConversationMessages(conversationId: number): Promise<AIMessage[]> {
  const client = await getApiClient();
  const res = await client.get(`/api/ai/conversations/${conversationId}/messages`);
  return res.data;
}

export async function deleteConversation(conversationId: number) {
  const client = await getApiClient();
  const res = await client.delete(`/api/ai/conversations/${conversationId}`);
  return res.data;
}

export async function confirmAIAction(payload: {
  message_id: number;
  conversation_id?: number | null;
  action_type: string;
  payload: any;
}) {
  const client = await getApiClient();
  const res = await client.post('/api/ai/actions/confirm', payload);
  return res.data;
}

export async function rejectAIAction(messageId: number) {
  const client = await getApiClient();
  const res = await client.post('/api/ai/actions/reject', { message_id: messageId });
  return res.data;
}
