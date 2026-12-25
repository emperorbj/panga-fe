export function AuthHeading({
  title,
  children,
}: {
  title: string
  children?: React.ReactNode
}) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl font-semibold">{title}</h1>
      {children && (
        <p className="mt-2 text-sm text-muted-foreground">{children}</p>
      )}
    </div>
  )
}
