import React, { useState } from "react";
import { Book, Plus, Edit, Trash2, Loader2, Search } from "lucide-react";
import { Button, Card, List, Modal, Input, Form, Tag, message } from "antd";
import {
  getDepartmentGlossary,
  addGlossaryTerm,
  updateGlossaryTerm,
  deleteGlossaryTerm,
} from "../../services/api";

interface GlossaryProps {
  departmentId: string;
  canManage?: boolean;
}

interface GlossaryTerm {
  id: string;
  term: string;
  definition: string;
  context: string | null;
  addedBy: string;
  addedAt: string;
}

export const Glossary: React.FC<GlossaryProps> = ({
  departmentId,
  canManage = false,
}) => {
  const [loading, setLoading] = useState(false);
  const [terms, setTerms] = useState<GlossaryTerm[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTerm, setEditingTerm] = useState<GlossaryTerm | null>(null);
  const [form] = Form.useForm();

  const loadGlossary = async () => {
    setLoading(true);
    try {
      const data = await getDepartmentGlossary(departmentId);
      setTerms(data);
    } catch (error) {
      message.error("Failed to load glossary");
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (values: { term: string; definition: string; context?: string }) => {
    try {
      await addGlossaryTerm(departmentId, values.term, values.definition, values.context);
      message.success("Term added to glossary");
      setModalVisible(false);
      form.resetFields();
      loadGlossary();
    } catch (error) {
      message.error("Failed to add term");
    }
  };

  const handleEdit = async (values: { definition: string; context?: string }) => {
    if (!editingTerm) return;
    try {
      await updateGlossaryTerm(departmentId, editingTerm.id, values.definition, values.context);
      message.success("Term updated");
      setModalVisible(false);
      setEditingTerm(null);
      form.resetFields();
      loadGlossary();
    } catch (error) {
      message.error("Failed to update term");
    }
  };

  const handleDelete = async (termId: string) => {
    try {
      await deleteGlossaryTerm(departmentId, termId);
      message.success("Term deleted");
      loadGlossary();
    } catch (error) {
      message.error("Failed to delete term");
    }
  };

  const openAddModal = () => {
    setEditingTerm(null);
    form.resetFields();
    setModalVisible(true);
  };

  const openEditModal = (term: GlossaryTerm) => {
    setEditingTerm(term);
    form.setFieldsValue({
      term: term.term,
      definition: term.definition,
      context: term.context || "",
    });
    setModalVisible(true);
  };

  const filteredTerms = terms.filter((t) =>
    t.term.toLowerCase().includes(searchTerm.toLowerCase())
  );

  React.useEffect(() => {
    loadGlossary();
  }, [departmentId]);

  return (
    <Card
      title={
        <div className="flex items-center gap-2">
          <Book className="w-5 h-5 text-purple-600" />
          <span>Department Glossary</span>
        </div>
      }
      extra={
        canManage && (
          <Button
            size="small"
            icon={<Plus className="w-4 h-4" />}
            onClick={openAddModal}
          >
            Add Term
          </Button>
        )
      }
      className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200"
    >
      <div className="mb-4">
        <Input
          placeholder="Search terms..."
          prefix={<Search className="w-4 h-4 text-gray-400" />}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : filteredTerms.length > 0 ? (
        <List
          dataSource={filteredTerms}
          renderItem={(term) => (
            <List.Item
              actions={
                canManage
                  ? [
                      <Button
                        size="small"
                        icon={<Edit className="w-4 h-4" />}
                        onClick={() => openEditModal(term)}
                      />,
                      <Button
                        size="small"
                        danger
                        icon={<Trash2 className="w-4 h-4" />}
                        onClick={() => handleDelete(term.id)}
                      />,
                    ]
                  : undefined
              }
            >
              <List.Item.Meta
                title={
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-purple-900">{term.term}</span>
                    <Tag color="purple">Term</Tag>
                  </div>
                }
                description={
                  <div className="text-sm">
                    <p className="text-gray-700">{term.definition}</p>
                    {term.context && (
                      <p className="text-gray-500 italic mt-1">Context: {term.context}</p>
                    )}
                  </div>
                }
              />
            </List.Item>
          )}
        />
      ) : (
        <div className="text-center py-8 text-gray-500">
          No glossary terms found
        </div>
      )}

      <Modal
        title={editingTerm ? "Edit Term" : "Add Term"}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setEditingTerm(null);
          form.resetFields();
        }}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={editingTerm ? handleEdit : handleAdd}
        >
          <Form.Item
            name="term"
            label="Term"
            rules={[{ required: true, message: "Please enter the term" }]}
          >
            <Input disabled={!!editingTerm} placeholder="e.g., API, Sprint, MVP" />
          </Form.Item>
          <Form.Item
            name="definition"
            label="Definition"
            rules={[{ required: true, message: "Please enter the definition" }]}
          >
            <Input.TextArea
              rows={3}
              placeholder="Enter the definition"
            />
          </Form.Item>
          <Form.Item name="context" label="Context (optional)">
            <Input.TextArea
              rows={2}
              placeholder="Additional context or usage examples"
            />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingTerm ? "Update" : "Add"}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};
