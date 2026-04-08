import { redirect } from 'next/navigation'

export default async function PostsRedirect({ params }) {
  const { id } = await params

  if (id) {
    redirect(`/community/post/${id}`)
  }

  return null
}
