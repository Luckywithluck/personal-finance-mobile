// mobile/src/components/ai/AIFloatingAssistant.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  sendChatMessage,
  getConversations,
  getConversationMessages,
  confirmAIAction,
  rejectAIAction,
  AIMessage,
} from '../../api/ai';

const SUGGESTED_PROMPTS = [
  "Analyze my spending this month",
  "Where am I spending most?",
  "Set my Food budget to $500",
  "How can I increase my savings rate?"
];

export default function AIFloatingAssistant() {
  const [modalVisible, setModalVisible] = useState(false);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (modalVisible) {
      loadConversations();
    }
  }, [modalVisible]);

  const loadConversations = async () => {
    try {
      const list = await getConversations();
      if (list.length > 0 && !conversationId) {
        setConversationId(list[0].id);
        fetchMessages(list[0].id);
      }
    } catch (e) {
      // Quiet fail if not authed yet
    }
  };

  const fetchMessages = async (convoId: number) => {
    try {
      const history = await getConversationMessages(convoId);
      setMessages(history);
    } catch (e) {
      console.log('Failed to fetch messages', e);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const query = textToSend || inputText;
    if (!query.trim() || loading) return;

    setInputText('');
    const tempUserMsg: AIMessage = {
      id: Date.now(),
      role: 'user',
      content: query,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setLoading(true);

    try {
      const res = await sendChatMessage(query, conversationId);
      if (res.conversation_id && res.conversation_id !== conversationId) {
        setConversationId(res.conversation_id);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: res.message_id,
          role: res.role,
          content: res.content,
          action_payload: res.action_payload,
          action_status: res.action_status,
          created_at: res.created_at,
        },
      ]);
    } catch (err: any) {
      Alert.alert("AI Error", err.message || "Failed to reach AI Assistant");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAction = async (msg: AIMessage) => {
    try {
      setLoading(true);
      await confirmAIAction({
        message_id: msg.id,
        conversation_id: conversationId,
        action_type: msg.action_payload.action,
        payload: msg.action_payload.details || msg.action_payload,
      });
      Alert.alert("Success", "Financial action executed!");
      if (conversationId) fetchMessages(conversationId);
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to confirm action");
    } finally {
      setLoading(false);
    }
  };

  const handleRejectAction = async (msgId: number) => {
    try {
      await rejectAIAction(msgId);
      if (conversationId) fetchMessages(conversationId);
    } catch (err: any) {
      console.log(err);
    }
  };

  const renderMessageItem = ({ item }: { item: AIMessage }) => {
    const isUser = item.role === 'user';
    return (
      <View style={[styles.msgWrapper, isUser ? styles.msgWrapperUser : styles.msgWrapperBot]}>
        <View style={[styles.msgBubble, isUser ? styles.msgBubbleUser : styles.msgBubbleBot]}>
          <Text style={[styles.msgText, isUser ? styles.msgTextUser : styles.msgTextBot]}>
            {item.content}
          </Text>
        </View>

        {/* Proposed Action Confirmation Box */}
        {item.role === 'assistant' && item.action_payload && (
          <View style={styles.actionCard}>
            <Text style={styles.actionTitle}>
              🛡️ {item.action_payload.title || "Proposed Action"}
            </Text>
            {item.action_status === 'pending_confirmation' ? (
              <View style={styles.actionBtnRow}>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.confirmBtn]}
                  onPress={() => handleConfirmAction(item)}
                >
                  <Text style={styles.confirmBtnText}>Confirm & Save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.cancelBtn]}
                  onPress={() => handleRejectAction(item.id)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ) : item.action_status === 'executed' ? (
              <Text style={styles.executedText}>✓ Confirmed & Applied</Text>
            ) : (
              <Text style={styles.cancelledText}>✗ Action Cancelled</Text>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <>
      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.85}
      >
        <Text style={styles.fabText}>✨ AI</Text>
      </TouchableOpacity>

      {/* Full Modal Chat Interface */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>AI Financial Advisor</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Messages Area */}
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderMessageItem}
            contentContainerStyle={styles.listContent}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>Hello! How can I assist your finances?</Text>
                <Text style={styles.emptySub}>Tap a prompt below or type your question:</Text>
                {SUGGESTED_PROMPTS.map((p, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.chip}
                    onPress={() => handleSend(p)}
                  >
                    <Text style={styles.chipText}>💡 {p}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            }
          />

          {loading && (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color="#6366f1" />
              <Text style={styles.loadingText}>Analyzing financial context...</Text>
            </View>
          )}

          {/* Footer Input Bar */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Ask financial question..."
              placeholderTextColor="#94a3b8"
            />
            <TouchableOpacity
              style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
              onPress={() => handleSend()}
              disabled={!inputText.trim() || loading}
            >
              <Text style={styles.sendBtnText}>Send</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    zIndex: 999,
  },
  fabText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: '#f8fafc',
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeBtn: {
    padding: 8,
  },
  closeBtnText: {
    color: '#94a3b8',
    fontSize: 18,
    fontWeight: 'bold',
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
  },
  msgWrapper: {
    marginBottom: 14,
  },
  msgWrapperUser: {
    alignItems: 'flex-end',
  },
  msgWrapperBot: {
    alignItems: 'flex-start',
  },
  msgBubble: {
    maxWidth: '82%',
    padding: 12,
    borderRadius: 14,
  },
  msgBubbleUser: {
    backgroundColor: '#6366f1',
    borderBottomRightRadius: 2,
  },
  msgBubbleBot: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderBottomLeftRadius: 2,
  },
  msgText: {
    fontSize: 14,
    lineHeight: 20,
  },
  msgTextUser: {
    color: '#ffffff',
  },
  msgTextBot: {
    color: '#f8fafc',
  },
  actionCard: {
    marginTop: 8,
    width: '85%',
    padding: 12,
    backgroundColor: '#1e293b',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#6366f1',
  },
  actionTitle: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  actionBtnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  confirmBtn: {
    backgroundColor: '#6366f1',
  },
  confirmBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  cancelBtn: {
    backgroundColor: '#334155',
  },
  cancelBtnText: {
    color: '#94a3b8',
    fontSize: 12,
  },
  executedText: {
    color: '#22c55e',
    fontSize: 12,
    fontWeight: 'bold',
  },
  cancelledText: {
    color: '#94a3b8',
    fontSize: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  emptySub: {
    color: '#94a3b8',
    fontSize: 13,
    marginBottom: 16,
  },
  chip: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginBottom: 8,
    width: '100%',
  },
  chipText: {
    color: '#e2e8f0',
    fontSize: 13,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  loadingText: {
    color: '#6366f1',
    fontSize: 12,
  },
  inputRow: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#1e293b',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#f8fafc',
    borderWidth: 1,
    borderColor: '#334155',
    fontSize: 14,
  },
  sendBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#475569',
  },
  sendBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
