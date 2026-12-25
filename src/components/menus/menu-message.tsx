import { HandPlatter } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface MenuMessageProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

export function MenuMessage({ title, description, children }: MenuMessageProps) {
  return (
    <Card>
      <CardContent className="space-y-4 py-10 text-center">
        <HandPlatter className="mx-auto h-12 w-12 text-primary" />
        <h2 className="text-xl font-semibold">{title}</h2>
        {description && <p className="text-muted-foreground">{description}</p>}
        {children}
      </CardContent>
    </Card>
  );
}
