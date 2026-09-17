import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useLocation } from "wouter";
import { ShieldCheck, ArrowRight, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

const loginSchema = z.object({
    username: z.string().min(3, "Username must be at least 3 characters"),
    password: z.string().min(6, "Password must be at least 6 characters"),
});

const registerSchema = z.object({
    username: z.string().min(3, "User ID must be at least 3 characters"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    email: z.string().email("Invalid email address"),
});

type LoginFormData = z.infer<typeof loginSchema>;
type RegisterFormData = z.infer<typeof registerSchema>;

export default function AuthPage() {
    const [, setLocation] = useLocation();
    const { user, login, register, isLoggingIn, isRegistering } = useAuth();
    const { toast } = useToast();
    const [activeTab, setActiveTab] = useState("login");

    const loginForm = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        defaultValues: { username: "", password: "" },
    });

    const registerForm = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            username: "",
            password: "",
            firstName: "",
            lastName: "",
            email: ""
        },
    });

    if (user) {
        setLocation("/");
        return null;
    }

    const onLogin = async (data: LoginFormData) => {
        try {
            await login(data);
            setLocation("/");
        } catch (error: any) {
            console.error(error);
            toast({
                variant: "destructive",
                title: "Login failed",
                description: error.message || "Please check your credentials and try again.",
            });
        }
    };

    const onRegister = async (data: RegisterFormData) => {
        try {
            await register(data);
            setLocation("/");
        } catch (error: any) {
            console.error("Registration error:", error);
            const message = error.message;

            if (message.includes("Username already exists")) {
                toast({
                    title: "Account already exists",
                    description: "Please login with your existing account.",
                    variant: "destructive",
                });
                setActiveTab("login");
                loginForm.setValue("username", data.username);
            } else {
                toast({
                    variant: "destructive",
                    title: "Registration failed",
                    description: message || "Please try again later.",
                });
            }
        }
    };

    return (
        <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
            {/* Left Side: Auth Form */}
            <div className="flex items-center justify-center p-8 bg-background">
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5 }}
                    className="w-full max-w-md space-y-8"
                >
                    <div className="text-center lg:text-left">
                        <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-primary/10 text-primary mb-6">
                            <ShieldCheck className="h-8 w-8" />
                        </div>
                        <h1 className="text-4xl font-black tracking-tight text-foreground mb-2">
                            Welcome back
                        </h1>
                        <p className="text-muted-foreground font-medium">
                            Securely access your churn analytics and predictions.
                        </p>
                    </div>

                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                        <TabsList className="grid w-full grid-cols-2 h-12 p-1 bg-muted/50 rounded-xl mb-8">
                            <TabsTrigger value="login" className="rounded-lg font-bold data-[state=active]:bg-background data-[state=active]:shadow-sm">Login</TabsTrigger>
                            <TabsTrigger value="register" className="rounded-lg font-bold data-[state=active]:bg-background data-[state=active]:shadow-sm">Register</TabsTrigger>
                        </TabsList>

                        <TabsContent value="login" className="mt-0">
                            <Form {...loginForm}>
                                <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-5">
                                    <FormField
                                        control={loginForm.control}
                                        name="username"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>User ID</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="Enter your user ID" {...field} className="h-12 px-4 rounded-xl border-border/60 focus:ring-primary/20" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={loginForm.control}
                                        name="password"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Password</FormLabel>
                                                <FormControl>
                                                    <Input type="password" placeholder="Enter your password" {...field} className="h-12 px-4 rounded-xl border-border/60 focus:ring-primary/20" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <Button type="submit" disabled={isLoggingIn} className="w-full h-14 text-lg font-bold rounded-xl shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]">
                                        {isLoggingIn ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
                                        Login to Dashboard
                                        {!isLoggingIn && <ArrowRight className="ml-2 h-5 w-5" />}
                                    </Button>
                                </form>
                            </Form>
                        </TabsContent>

                        <TabsContent value="register" className="mt-0">
                            <Form {...registerForm}>
                                <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <FormField
                                            control={registerForm.control}
                                            name="firstName"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>First Name</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="John" {...field} className="h-11 px-4 rounded-xl border-border/60" />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={registerForm.control}
                                            name="lastName"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Last Name</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="Doe" {...field} className="h-11 px-4 rounded-xl border-border/60" />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>

                                    <FormField
                                        control={registerForm.control}
                                        name="email"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Email Address</FormLabel>
                                                <FormControl>
                                                    <Input type="email" placeholder="john@example.com" {...field} className="h-11 px-4 rounded-xl border-border/60" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={registerForm.control}
                                        name="username"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>User ID (Username)</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="Choose a user ID" {...field} className="h-11 px-4 rounded-xl border-border/60" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={registerForm.control}
                                        name="password"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Password</FormLabel>
                                                <FormControl>
                                                    <Input type="password" placeholder="Min. 6 characters" {...field} className="h-11 px-4 rounded-xl border-border/60" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <Button type="submit" disabled={isRegistering} className="w-full h-14 text-lg font-bold rounded-xl shadow-lg shadow-primary/20 mt-2">
                                        {isRegistering ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
                                        Create Free Account
                                        {!isRegistering && <ArrowRight className="ml-2 h-5 w-5" />}
                                    </Button>
                                </form>
                            </Form>
                        </TabsContent>
                    </Tabs>
                </motion.div>
            </div>

            {/* Right Side: Visual Content */}
            <div className="hidden lg:flex relative overflow-hidden bg-primary/5 items-center justify-center p-20">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-primary/5"></div>
                <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_-20%,rgba(59,130,246,0.1),transparent)]"></div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="relative z-10 space-y-24"
                >
                    <div className="space-y-12">
                        <div className="space-y-4">
                            <h2 className="text-5xl font-black leading-[1.1] tracking-tight">
                                Enterprise Churn <br />
                                Predictive Analytics
                            </h2>
                            <p className="text-xl text-muted-foreground font-medium max-w-md leading-relaxed">
                                Empower your retention team with explainable AI and real-time customer health scores.
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-8">
                            <div className="p-6 rounded-[2rem] bg-background border border-border/40 shadow-xl shadow-black/5">
                                <div className="text-4xl font-black text-primary mb-2">94%</div>
                                <div className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Accuracy Rate</div>
                            </div>
                            <div className="p-6 rounded-[2rem] bg-background border border-border/40 shadow-xl shadow-black/5">
                                <div className="text-4xl font-black text-primary mb-2">2.4x</div>
                                <div className="text-sm font-bold text-muted-foreground uppercase tracking-wider">ROI Boost</div>
                            </div>
                        </div>
                    </div>

                    <div className="relative">
                        <div className="absolute -inset-10 bg-primary/20 blur-[100px] rounded-full opacity-50"></div>
                        <img
                            src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80"
                            alt="Analytics Preview"
                            className="relative w-full rounded-[2rem] shadow-2xl border border-white/20"
                        />
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
