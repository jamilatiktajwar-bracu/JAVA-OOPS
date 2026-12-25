public class VIPConcert extends Concert {
    public VIPConcert(String venue, String showtime) {
        super(venue, showtime);
    }

    // VIP ticket ekta kore
    public void buyTicket() {
        buyTicket("VIP", 1);
    }
}
