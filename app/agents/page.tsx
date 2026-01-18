"use client"

import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, Edit, Trash2, Bot } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { useRouter } from "next/navigation"
import { AgentFormDialog } from "@/components/agents/agent-form-dialog"
import { useState } from "react"

export default function AgentsPage() {
  const router = useRouter()
  const [formOpen, setFormOpen] = useState(false)
  const [editingAgent, setEditingAgent] = useState<string | null>(null)
  
  const { data: agents, isLoading, refetch } = trpc.agent.list.useQuery()
  const deleteAgent = trpc.agent.delete.useMutation({
    onSuccess: () => {
      refetch()
    },
  })

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this agent?")) {
      await deleteAgent.mutateAsync({ id })
    }
  }

  const handleEdit = (id: string) => {
    setEditingAgent(id)
    setFormOpen(true)
  }

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading agents...</p>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Agents</h1>
            <p className="text-muted-foreground">Create and manage your AI agents</p>
          </div>
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Agent
          </Button>
        </div>

        {agents && agents.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {agents.map((agent) => (
              <Card key={agent.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <Bot className="h-5 w-5 text-primary" />
                      <CardTitle className="text-xl">{agent.name}</CardTitle>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(agent.id)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(agent.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <CardDescription>{agent.model}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge variant={agent.isPublic ? "default" : "secondary"}>
                        {agent.isPublic ? "Public" : "Private"}
                      </Badge>
                      <Badge variant="outline">Temp: {agent.temperature}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      <p>{agent.agentTools.filter((t) => t.enabled).length} tools enabled</p>
                      <p>{agent._count.chatSessions} sessions</p>
                      <p>{agent._count.documents} documents</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>No agents yet</CardTitle>
              <CardDescription>
                Create your first agent to get started
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setFormOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Agent
              </Button>
            </CardContent>
          </Card>
        )}

        <AgentFormDialog
          open={formOpen}
          onOpenChange={(open) => {
            setFormOpen(open)
            if (!open) {
              setEditingAgent(null)
            }
          }}
          agentId={editingAgent}
          onSuccess={() => {
            refetch()
            setFormOpen(false)
            setEditingAgent(null)
          }}
        />
      </div>
    </MainLayout>
  )
}

