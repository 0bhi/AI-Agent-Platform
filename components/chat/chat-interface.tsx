"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Send, Loader2 } from "lucide-react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { Badge } from "@/components/ui/badge"
import { trpc } from "@/lib/trpc/client"

interface ChatInterfaceProps {
  session: {
    id: string
    agent: {
      id: string
      name: string
    }
    messages: Array<{
      id: string
      role: string
      content: string
      toolCalls?: any
    }>
  }
}

export function ChatInterface({ session }: ChatInterfaceProps) {
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState(session.messages)
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const utils = trpc.useUtils()

  const executeAgent = trpc.agent.execute.useMutation()
  const addMessage = trpc.chat.addMessage.useMutation()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage = input.trim()
    setInput("")
    setIsLoading(true)

    try {
      // Save user message to database
      const savedUserMessage = await addMessage.mutateAsync({
        sessionId: session.id,
        role: "user",
        content: userMessage,
      })

      // Add user message to local state
      const newUserMessage = {
        id: savedUserMessage.id,
        role: "user",
        content: userMessage,
      }
      setMessages((prev) => [...prev, newUserMessage])

      // Execute agent
      const result = await executeAgent.mutateAsync({
        agentId: session.agent.id,
        input: userMessage,
        sessionId: session.id,
      })

      // Get the final answer from the execution trace
      if (result.success && result.trace.steps.length > 0) {
        const finalStep = result.trace.steps.find((s) => s.type === "final")
        if (finalStep) {
          // Refresh session to get the saved assistant message
          const updatedSession = await utils.chat.getSession.fetch({
            sessionId: session.id,
          })
          setMessages(updatedSession.messages)
        } else {
          // If no final step, show error or use the last step
          const errorMessage = result.error || "No response generated"
          setMessages((prev) => [
            ...prev,
            {
              id: `error-${Date.now()}`,
              role: "assistant",
              content: `Error: ${errorMessage}`,
            },
          ])
        }
      } else {
        // Handle execution failure
        const errorMessage = result.error || "Agent execution failed"
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: "assistant",
            content: `Error: ${errorMessage}`,
          },
        ])
      }
    } catch (error) {
      // Handle errors
      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred"
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: `Error: ${errorMessage}`,
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col border rounded-lg overflow-hidden">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <Card
              className={`max-w-[80%] p-4 ${
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted"
              }`}
            >
              {message.toolCalls && (
                <div className="mb-2 flex flex-wrap gap-1">
                  {Array.isArray(message.toolCalls) &&
                    message.toolCalls.map((call: any, idx: number) => (
                      <Badge key={idx} variant="outline" className="text-xs">
                        {call.name || "Tool"}
                      </Badge>
                    ))}
                </div>
              )}
              {message.role === "assistant" ? (
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {message.content}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{message.content}</p>
              )}
            </Card>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <Card className="p-4 bg-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
            </Card>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="border-t p-4">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button type="submit" disabled={isLoading || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  )
}

