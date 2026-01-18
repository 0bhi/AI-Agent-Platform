"use client"

import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Plus, MessageSquare } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useState } from "react"

export default function ChatPage() {
  const router = useRouter()
  const { data: sessions, isLoading } = trpc.chat.listSessions.useQuery()

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading sessions...</p>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Chat Sessions</h1>
            <p className="text-muted-foreground">Start conversations with your agents</p>
          </div>
          <Button asChild>
            <Link href="/chat/new">
              <Plus className="mr-2 h-4 w-4" />
              New Session
            </Link>
          </Button>
        </div>

        {sessions && sessions.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sessions.map((session) => (
              <Link key={session.id} href={`/chat/${session.id}`}>
                <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold">{session.title}</h3>
                    <MessageSquare className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Agent: {session.agent.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {session._count.messages} messages
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <Card className="p-8 text-center">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No chat sessions yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Start a new conversation with one of your agents
            </p>
            <Button asChild>
              <Link href="/chat/new">Create Session</Link>
            </Button>
          </Card>
        )}
      </div>
    </MainLayout>
  )
}

