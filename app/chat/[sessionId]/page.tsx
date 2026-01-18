"use client"

import { MainLayout } from "@/components/layout/main-layout"
import { ChatInterface } from "@/components/chat/chat-interface"
import { trpc } from "@/lib/trpc/client"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Bot, MessageSquare } from "lucide-react"

export default function ChatSessionPage({ params }: { params: { sessionId: string } }) {
  const router = useRouter()
  const isNewSession = params.sessionId === "new"
  
  const { data: session, isLoading } = trpc.chat.getSession.useQuery(
    {
      sessionId: params.sessionId,
    },
    {
      enabled: !isNewSession, // Skip query when creating new session
    }
  )

  const { data: agents, isLoading: isLoadingAgents } = trpc.agent.list.useQuery(
    undefined,
    {
      enabled: isNewSession, // Only load agents when creating new session
    }
  )

  const createSession = trpc.chat.createSession.useMutation({
    onSuccess: (newSession) => {
      router.push(`/chat/${newSession.id}`)
    },
  })

  const handleAgentSelect = async (agentId: string) => {
    await createSession.mutateAsync({ agentId })
  }

  // Show agent selection UI for "new" session
  if (isNewSession) {
    if (isLoadingAgents) {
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
          <div>
            <h1 className="text-3xl font-bold">Start New Chat</h1>
            <p className="text-muted-foreground">Select an agent to start a conversation</p>
          </div>

          {agents && agents.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {agents.map((agent) => (
                <Card
                  key={agent.id}
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => handleAgentSelect(agent.id)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <Bot className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">{agent.name}</CardTitle>
                    </div>
                    <CardDescription className="line-clamp-2 mt-2">
                      {agent.systemPrompt || "No system prompt set"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        Model: {agent.model}
                      </span>
                      <Button size="sm" disabled={createSession.isPending}>
                        <MessageSquare className="mr-2 h-4 w-4" />
                        Start Chat
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center">
              <Bot className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No agents available</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create an agent first to start a conversation
              </p>
              <Button onClick={() => router.push("/agents")}>
                Go to Agents
              </Button>
            </Card>
          )}
        </div>
      </MainLayout>
    )
  }

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading session...</p>
        </div>
      </MainLayout>
    )
  }

  if (!session) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Session not found</p>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="h-[calc(100vh-8rem)] flex flex-col">
        <div className="mb-4">
          <h1 className="text-2xl font-bold">{session.title}</h1>
          <p className="text-sm text-muted-foreground">Agent: {session.agent.name}</p>
        </div>
        <ChatInterface session={session} />
      </div>
    </MainLayout>
  )
}

