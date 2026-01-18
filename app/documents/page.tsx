"use client"

import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, FileText, Trash2, Loader2 } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { useState } from "react"
import { DocumentUploadDialog } from "@/components/documents/document-upload-dialog"

export default function DocumentsPage() {
  const [uploadOpen, setUploadOpen] = useState(false)
  
  const { data: documents, isLoading, refetch } = trpc.document.list.useQuery()
  const deleteDocument = trpc.document.delete.useMutation({
    onSuccess: () => {
      refetch()
    },
  })

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this document?")) {
      await deleteDocument.mutateAsync({ id })
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ready":
        return <Badge variant="default">Ready</Badge>
      case "processing":
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <Loader2 className="h-3 w-3 animate-spin" />
            Processing
          </Badge>
        )
      case "error":
        return <Badge variant="destructive">Error</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading documents...</p>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Documents</h1>
            <p className="text-muted-foreground">Manage your knowledge base documents</p>
          </div>
          <Button onClick={() => setUploadOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Upload Document
          </Button>
        </div>

        {documents && documents.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {documents.map((document) => (
              <Card key={document.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">{document.name}</CardTitle>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(document.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <CardDescription>{document.agent.name}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {getStatusBadge(document.status)}
                    <div className="text-sm text-muted-foreground">
                      <p>Type: {document.type}</p>
                      <p>{document._count.chunks} chunks</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>No documents yet</CardTitle>
              <CardDescription>
                Upload documents to build your knowledge base
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setUploadOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Upload Document
              </Button>
            </CardContent>
          </Card>
        )}

        <DocumentUploadDialog
          open={uploadOpen}
          onOpenChange={(open) => {
            setUploadOpen(open)
          }}
          onSuccess={() => {
            refetch()
            setUploadOpen(false)
          }}
        />
      </div>
    </MainLayout>
  )
}

