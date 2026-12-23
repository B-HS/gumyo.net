'use client'

import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@sharpening/core/components/dialog'
import { Input } from '@sharpening/core/components/input'
import { Bookmark, LogIn, LogOut } from 'lucide-react'
import Link from 'next/link'
import type { FC, FormEvent } from 'react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useLogin, useLogout, useMe } from '@entities/auth/auth.client'

export const AuthNav: FC = () => {
    const [isOpen, setIsOpen] = useState(false)
    const [username, setUsername] = useState('')
    const { data: me } = useMe()
    const login = useLogin()
    const logout = useLogout()

    const handleLogin = (event: FormEvent) => {
        event.preventDefault()
        const trimmed = username.trim()
        if (!trimmed) return
        login.mutate(trimmed, {
            onSuccess: () => {
                setIsOpen(false)
                setUsername('')
                toast.success(`${trimmed} 님 환영합니다`)
            },
            onError: () => toast.error('로그인에 실패했습니다'),
        })
    }

    if (me?.user)
        return (
            <>
                <Button asChild variant='ghost' size='bar'>
                    <Link href='/bookmarks'>
                        <Bookmark />
                        <span className='max-sm:sr-only'>{me.user.username}</span>
                    </Link>
                </Button>
                <Button variant='ghost' size='bar-icon' aria-label='로그아웃' onClick={() => logout.mutate()}>
                    <LogOut className='size-4' />
                </Button>
            </>
        )

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant='ghost' size='bar'>
                    <LogIn />
                    로그인
                </Button>
            </DialogTrigger>
            <DialogContent aria-describedby={undefined}>
                <form onSubmit={handleLogin}>
                    <DialogHeader>
                        <DialogTitle>로그인</DialogTitle>
                    </DialogHeader>
                    <div className='p-4'>
                        <Input placeholder='유저이름' aria-label='유저이름' value={username} onChange={(event) => setUsername(event.target.value)} />
                    </div>
                    <DialogFooter>
                        <Button type='submit' disabled={login.isPending}>
                            시작하기
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
