import { useState, useRef, useEffect } from "react";
import { apiUrl } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, Bot, User, Sparkles, X, Minimize2, Maximize2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface Message {
    role: "user" | "bot";
    content: string;
    timestamp: Date;
    suggestions?: string[];
}

interface Props {
    customerId?: number;
    customerData?: any;
    context?: any;
    className?: string;
}

export function RetentionChatbot({ customerId, customerData, context, className }: Props) {
    const [isOpen, setIsOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            role: "bot",
            content: "👋 Hi! I'm your AI Retention Assistant. I can help you understand customer churn risk, suggest retention offers, and provide account insights. What would you like to know?",
            timestamp: new Date(),
            suggestions: [
                "Why is this customer at risk?",
                "What retention offers can we make?",
                "Show account summary",
            ]
        }
    ]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const sendMessage = async (messageText?: string) => {
        const textToSend = messageText || input.trim();
        if (!textToSend) return;

        // Add user message
        const userMessage: Message = {
            role: "user",
            content: textToSend,
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMessage]);
        setInput("");
        setIsLoading(true);

        try {
            // Call retention chatbot API
            const response = await fetch(apiUrl("/api/chatbot/retention"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    message: textToSend,
                    customerId,
                    context: {
                        ...context,
                        customerData,
                    }
                })
            });

            if (response.ok) {
                const data = await response.json();

                const botMessage: Message = {
                    role: "bot",
                    content: data.response,
                    timestamp: new Date(),
                    suggestions: data.suggestions || []
                };

                setMessages(prev => [...prev, botMessage]);
            } else {
                throw new Error("Failed to get response");
            }
        } catch (error) {
            console.error("Chat error:", error);

            const errorMessage: Message = {
                role: "bot",
                content: "I'm sorry, I encountered an error. Please try again.",
                timestamp: new Date()
            };

            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSuggestionClick = (suggestion: string) => {
        sendMessage(suggestion);
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    if (!isOpen) {
        return (
            <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={cn("fixed bottom-6 right-6 z-50", className)}
            >
                <Button
                    onClick={() => setIsOpen(true)}
                    size="lg"
                    className="rounded-full w-16 h-16 shadow-2xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                    <MessageCircle className="w-6 h-6" />
                    <span className="sr-only">Open chatbot</span>
                </Button>
                <div className="absolute -top-1 -right-1">
                    <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                    </span>
                </div>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ scale: 0.8, opacity: 0, y: 100 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 100 }}
            className={cn(
                "fixed bottom-6 right-6 z-50",
                isMinimized ? "w-80" : "w-96",
                className
            )}
        >
            <Card className="shadow-2xl border-2 border-blue-200">
                {/* Header */}
                <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Bot className="w-6 h-6" />
                                <Sparkles className="w-3 h-3 absolute -top-1 -right-1 text-yellow-300" />
                            </div>
                            <div>
                                <CardTitle className="text-white text-lg">Retention AI</CardTitle>
                                <p className="text-xs text-blue-100">Always here to help</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsMinimized(!isMinimized)}
                                className="text-white hover:bg-white/20 h-8 w-8 p-0"
                            >
                                {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsOpen(false)}
                                className="text-white hover:bg-white/20 h-8 w-8 p-0"
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                </CardHeader>

                <AnimatePresence>
                    {!isMinimized && (
                        <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: "auto" }}
                            exit={{ height: 0 }}
                            className="overflow-hidden"
                        >
                            {/* Messages */}
                            <CardContent className="p-4 h-[500px] overflow-y-auto bg-gray-50">
                                <div className="space-y-4">
                                    {messages.map((message, index) => (
                                        <motion.div
                                            key={index}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: index * 0.1 }}
                                            className={cn(
                                                "flex gap-3",
                                                message.role === "user" ? "justify-end" : "justify-start"
                                            )}
                                        >
                                            {message.role === "bot" && (
                                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                                                    <Bot className="w-5 h-5 text-white" />
                                                </div>
                                            )}

                                            <div className={cn(
                                                "flex flex-col gap-2 max-w-[75%]",
                                                message.role === "user" ? "items-end" : "items-start"
                                            )}>
                                                <div className={cn(
                                                    "rounded-2xl px-4 py-2 shadow-sm",
                                                    message.role === "user"
                                                        ? "bg-blue-600 text-white rounded-br-none"
                                                        : "bg-white text-gray-900 rounded-bl-none border"
                                                )}>
                                                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                                </div>

                                                {/* Suggestions */}
                                                {message.role === "bot" && message.suggestions && message.suggestions.length > 0 && (
                                                    <div className="flex flex-wrap gap-2 mt-1">
                                                        {message.suggestions.map((suggestion, i) => (
                                                            <Button
                                                                key={i}
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => handleSuggestionClick(suggestion)}
                                                                className="text-xs h-7 bg-white hover:bg-blue-50 border-blue-200"
                                                            >
                                                                {suggestion}
                                                            </Button>
                                                        ))}
                                                    </div>
                                                )}

                                                <p className="text-xs text-gray-400">
                                                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </p>
                                            </div>

                                            {message.role === "user" && (
                                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center">
                                                    <User className="w-5 h-5 text-white" />
                                                </div>
                                            )}
                                        </motion.div>
                                    ))}

                                    {isLoading && (
                                        <div className="flex gap-3 justify-start">
                                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                                                <Bot className="w-5 h-5 text-white" />
                                            </div>
                                            <div className="bg-white rounded-2xl rounded-bl-none px-4 py-3 shadow-sm border">
                                                <div className="flex gap-1">
                                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div ref={messagesEndRef} />
                                </div>
                            </CardContent>

                            {/* Input */}
                            <div className="border-t p-4 bg-white">
                                {context?.riskLevel && (
                                    <div className="mb-2 flex items-center gap-2">
                                        <Badge variant={context.riskLevel === "High" ? "destructive" : context.riskLevel === "Medium" ? "default" : "secondary"}>
                                            {context.riskLevel} Risk
                                        </Badge>
                                        {customerId && (
                                            <span className="text-xs text-gray-500">Customer #{customerId}</span>
                                        )}
                                    </div>
                                )}

                                <div className="flex gap-2">
                                    <label htmlFor="chat-input" className="sr-only">Ask a question</label>
                                    <Input
                                        id="chat-input"
                                        name="chat-message"
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        onKeyPress={handleKeyPress}
                                        placeholder="Ask about retention strategies..."
                                        className="flex-1"
                                        disabled={isLoading}
                                    />
                                    <Button
                                        onClick={() => sendMessage()}
                                        disabled={!input.trim() || isLoading}
                                        className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                                    >
                                        <Send className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </Card>
        </motion.div>
    );
}
