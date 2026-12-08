export default function MessagesIndexPage() {
    return (
        <div className="flex h-[calc(100dvh-8rem)] items-center justify-center rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200">
            <div>
                <div className="text-5xl">💬</div>
                <p className="mt-3 text-lg font-semibold">Sélectionne une discussion</p>
                <p className="mt-1 text-sm text-gray-600">
                    Choisis une conversation dans la liste pour lire et répondre.
                </p>
            </div>
        </div>
    );
}