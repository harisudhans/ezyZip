import requireAuth from "../../middlewares/auth.js";
import {expect,test,describe} from '@jest/globles';
describe("Testing authenticate middleware", () => {
    let req;
    let res;
    let next;
    req={
        headers: {}
    };
    res={
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
    };
    next=jest.fn();
    test("Auth head is missing",()=>
    {
        expect(next).not.toHaveBeenCalled();
    });
    test("Auth token structure is invalid",()=>
    {
        req={headers: {authorization: "tokenGoseHere"}};
        requireAuth(req,res,next);
        expect(res.status).toBe(401);
        expect(res.json).toHaveBeenCalledWith({ message: "login required" });
        expect(next).not.toHaveBeenCalled();

    });
});
