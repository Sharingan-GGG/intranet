import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/signature-generator/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/signature-generator/ui/card";

const SECTIONS = [
  {
    title: "Where do I find my details?",
    steps: [
      "Job title: as shown in your Google profile or employment contract.",
      "Direct phone: ask IT or check your phone system profile.",
      "Photo: comes from your Google account profile photo. To change it, update your Google profile photo (or ask IT).",
    ],
  },
  {
    title: "Add it to Gmail",
    steps: [
      "Click 'Copy signature'.",
      "In Gmail, click the gear icon → See all settings → General tab.",
      "Scroll to Signature → Create new → give it a name (e.g., 'CTG', 'FB', 'FBTC').",
      "For the best results, press 'Enter' a few times then paste into the signature box (Ctrl+V, or Cmd+V on a Mac). Links and the banner stay clickable.",
      "Set the corresponding signature for each brand's email and replies, then click Save Changes at the bottom.",
    ],
  },
];

export default function InstructionsPanel() {
  return (
    <Card className="w-full max-w-170">
      <CardHeader>
        <CardTitle>How to use your signature</CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion>
          {SECTIONS.map((s) => (
            <AccordionItem key={s.title} value={s.title}>
              <AccordionTrigger>{s.title}</AccordionTrigger>
              <AccordionContent>
                <ol className="list-decimal pl-5 text-muted-foreground [&>li+li]:mt-1.5">
                  {s.steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </CardContent>
    </Card>
  );
}
