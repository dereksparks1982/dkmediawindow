# Live tile preview hit testing (v1.405.0)

Owner correction: hovering previous/next arrows must NOT play the tile's media. Apply to the Windows board and sidebar through the shared media-preview controller. Navigation arrows, favourites, resize grips and Library action controls are excluded; hovering the picture retains existing preview behavior. Entering controls cancels pending hover activation and releases active preview audio/local media; returning to picture can activate preview. Existing muted live TV tile rotation remains independent. No layout, playback history or arrow click behavior changed.

The controller uses actual pointer hit testing after the tile reveal handler, not only parent :hover, and checks the target again during asynchronous activation. Six isolated hit assertions passed; regression fixture included. Electron pointer integration, rapid arrow clicking and title replacement still need runtime tests. No local sync.
