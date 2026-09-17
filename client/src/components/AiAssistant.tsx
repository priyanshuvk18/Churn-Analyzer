import { useState, useRef, useEffect } from "react";
import { useAiAssistant } from "@/hooks/use-customers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bot, User, Send, X, Loader2, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface Message {
    role: "user" | "assistant";
    content: string;
}

export function AiAssistant({ context }: { context?: any }) {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState<Message[]>([
        { role: "assistant", content: "Hi! I'm your ChurnGuard AI assistant. How can I help you with customer retention today?" }
    ]);
    const scrollRef = useRef<HTMLDivElement>(null);
    const { mutate, isPending } = useAiAssistant();

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isOpen]);

    const handleSend = () => {
        if (!input.trim() || isPending) return;

        const userMsg = input.trim();
        setInput("");
        setMessages(prev => [...prev, { role: "user", content: userMsg }]);

        mutate({ message: userMsg, context }, {
            onSuccess: (data) => {
                setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
            },
            onError: () => {
                setMessages(prev => [...prev, { role: "assistant", content: "I'm sorry, I'm having trouble thinking right now. Please try again later." }]);
            }
        });
    };

    return (
        <>
            {/* Floating Button */}
            <Button
                onClick={() => setIsOpen(true)}
                className={cn(
                    "fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-2xl z-50 transition-all duration-300",
                    isOpen ? "scale-0" : "scale-100"
                )}
            >
                <Bot className="h-6 w-6" />
            </Button>

            {/* Chat Window */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        className="fixed bottom-6 right-6 w-[400px] h-[600px] z-50 pointer-events-auto"
                    >
                        <Card className="h-full flex flex-col shadow-2xl border-primary/20 overflow-hidden">
                            <CardHeader className="bg-primary text-primary-foreground py-4 flex flex-row items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="bg-white/20 p-1.5 rounded-lg">
                                        <Sparkles className="h-5 w-5" />
                                    </div>
                                    <CardTitle className="text-lg">AI Retention Coach</CardTitle>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-primary-foreground hover:bg-white/10">
                                    <X className="h-5 w-5" />
                                </Button>
                            </CardHeader>

                            <CardContent className="flex-1 overflow-hidden p-0 flex flex-col bg-slate-50">
                                <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                                    <div className="space-y-4">
                                        {messages.map((m, i) => (
                                            <motion.div
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: i * 0.05 }}
                                                key={i}
                                                className={cn("flex gap-3", m.role === "user" ? "flex-row-reverse" : "flex-row")}
                                            >
                                                <div className={cn(
                                                    "h-9 w-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm transition-transform hover:scale-110",
                                                    m.role === "user" ? "bg-primary text-primary-foreground" : "bg-white text-primary border border-primary/10"
                                                )}>
                                                    {m.role === "user" ? <User className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
                                                </div>
                                                <div className={cn(
                                                    "max-w-[85%] rounded-[1.25rem] p-4 text-sm shadow-sm leading-relaxed",
                                                    m.role === "user"
                                                        ? "bg-primary text-primary-foreground rounded-tr-none"
                                                        : "bg-white text-slate-800 border border-slate-100 rounded-tl-none"
                                                )}>
                                                    {m.content}
                                                </div>
                                            </motion.div>
                                        ))}
                                        {isPending && (
                                            <motion.div
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                className="flex gap-3"
                                            >
                                                <div className="h-8 w-8 rounded-xl bg-white text-primary border border-primary/10 flex items-center justify-center shrink-0 shadow-sm animate-pulse">
                                                    <Sparkles className="h-4 w-4" />
                                                </div>
                                                <div className="bg-white text-slate-800 border border-slate-200 rounded-2xl rounded-tl-none p-4 shadow-sm flex items-center gap-1">
                                                    <span className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                                    <span className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                                    <span className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                                </div>
                                            </motion.div>
                                        )}
                                    </div>
                                </ScrollArea>

                                <div className="p-4 bg-white border-t border-slate-100 flex gap-2">
                                    <label htmlFor="ai-assist-input" className="sr-only">Ask a question</label>
                                    <Input
                                        id="ai-assist-input"
                                        name="ai-assist-message"
                                        placeholder="Ask about retention strategies..."
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        onKeyDown={(e) => e.key === "Enter" && handleSend()}
                                        className="rounded-xl border-slate-200"
                                    />
                                    <Button size="icon" onClick={handleSend} disabled={isPending || !input.trim()} className="rounded-xl shrink-0">
                                        <Send className="h-4 w-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
