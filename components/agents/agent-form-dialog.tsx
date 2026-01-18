"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { trpc } from "@/lib/trpc/client"

const AVAILABLE_TOOLS = [
  { id: "web_search", name: "Web Search", description: "Search the web for information" },
  { id: "calculator", name: "Calculator", description: "Perform mathematical calculations" },
  { id: "knowledge_base", name: "Knowledge Base", description: "Search uploaded documents" },
  { id: "code_executor", name: "Code Executor", description: "Execute Python/JavaScript code" },
  { id: "file_read", name: "File Read", description: "Read files from storage" },
  { id: "file_write", name: "File Write", description: "Write files to storage" },
  { id: "api_caller", name: "API Caller", description: "Make REST API calls" },
  { id: "create_artifact", name: "Create Artifact", description: "Save generated content" },
] as const

interface AgentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  agentId?: string | null
  onSuccess?: () => void
}

export function AgentFormDialog({ open, onOpenChange, agentId, onSuccess }: AgentFormDialogProps) {
  const [name, setName] = useState("")
  const [systemPrompt, setSystemPrompt] = useState("")
  const [model, setModel] = useState<"llama-3.3-70b-versatile" | "llama-3.1-8b-instant" | "mixtral-8x7b-32768">("llama-3.3-70b-versatile")
  const [temperature, setTemperature] = useState([0.7])
  const [maxTokens, setMaxTokens] = useState(4096)
  const [isPublic, setIsPublic] = useState(false)
  const [tools, setTools] = useState<Record<string, boolean>>({
    web_search: true,
    calculator: true,
    knowledge_base: true,
  })

  const { data: agent, isLoading: isLoadingAgent } = trpc.agent.getById.useQuery(
    { id: agentId! },
    { enabled: !!agentId && open }
  )

  const createAgent = trpc.agent.create.useMutation({
    onSuccess: () => {
      onSuccess?.()
    },
  })

  const updateAgent = trpc.agent.update.useMutation({
    onSuccess: () => {
      onSuccess?.()
    },
  })

  // Load agent data when editing
  useEffect(() => {
    if (agent) {
      setName(agent.name)
      setSystemPrompt(agent.systemPrompt || "")
      setModel(agent.model as any)
      setTemperature([agent.temperature])
      setMaxTokens(agent.maxTokens)
      setIsPublic(agent.isPublic)
      const toolsState: Record<string, boolean> = {}
      agent.agentTools.forEach((tool) => {
        toolsState[tool.toolName] = tool.enabled
      })
      setTools(toolsState)
    } else if (!agentId) {
      // Reset form for new agent
      setName("")
      setSystemPrompt("")
      setModel("llama-3.3-70b-versatile")
      setTemperature([0.7])
      setMaxTokens(4096)
      setIsPublic(false)
      setTools({
        web_search: true,
        calculator: true,
        knowledge_base: true,
      })
    }
  }, [agent, agentId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const agentData = {
      name,
      systemPrompt,
      model,
      temperature: temperature[0]!,
      maxTokens,
      tools,
      isPublic,
    }

    if (agentId) {
      await updateAgent.mutateAsync({
        id: agentId,
        ...agentData,
      })
    } else {
      await createAgent.mutateAsync(agentData)
    }
  }

  const toggleTool = (toolId: string) => {
    setTools((prev) => ({
      ...prev,
      [toolId]: !prev[toolId],
    }))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{agentId ? "Edit Agent" : "Create Agent"}</DialogTitle>
          <DialogDescription>
            Configure your AI agent with custom prompts, models, and tools.
          </DialogDescription>
        </DialogHeader>

        {isLoadingAgent && agentId ? (
          <div className="py-8 text-center text-muted-foreground">Loading agent...</div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My AI Agent"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="systemPrompt">System Prompt</Label>
              <Textarea
                id="systemPrompt"
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="You are a helpful AI assistant..."
                rows={4}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="model">Model</Label>
                <Select value={model} onValueChange={(value: any) => setModel(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="llama-3.3-70b-versatile">Llama 3.3 70B Versatile (Best Quality, Free Tier)</SelectItem>
                    <SelectItem value="llama-3.1-8b-instant">Llama 3.1 8B Instant (Fast, Free Tier)</SelectItem>
                    <SelectItem value="mixtral-8x7b-32768">Mixtral 8x7B (Efficient, Free Tier)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxTokens">Max Tokens</Label>
                <Input
                  id="maxTokens"
                  type="number"
                  min={1}
                  max={8192}
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Temperature: {temperature[0]?.toFixed(1)}</Label>
              <Slider
                value={temperature}
                onValueChange={setTemperature}
                min={0}
                max={2}
                step={0.1}
              />
            </div>

            <div className="space-y-4">
              <Label>Tools</Label>
              <div className="grid grid-cols-2 gap-3">
                {AVAILABLE_TOOLS.map((tool) => (
                  <div key={tool.id} className="flex items-center space-x-2">
                    <Switch
                      checked={tools[tool.id] || false}
                      onCheckedChange={() => toggleTool(tool.id)}
                    />
                    <div className="flex-1">
                      <Label className="font-normal cursor-pointer" htmlFor={`tool-${tool.id}`}>
                        {tool.name}
                      </Label>
                      <p className="text-xs text-muted-foreground">{tool.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                checked={isPublic}
                onCheckedChange={setIsPublic}
              />
              <Label htmlFor="isPublic">Make agent public</Label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createAgent.isPending || updateAgent.isPending}>
                {agentId ? "Update" : "Create"} Agent
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

